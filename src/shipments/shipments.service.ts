import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { OrderStatus, ShipmentStatus } from '../config/enum.js';
import { Order } from '../orders/entities/order.entity.js';
import { CreateShipmentDto } from './dto/create-shipment.dto.js';
import { Shipment } from './entities/shipment.entity.js';

/**
 * Service yang mengelola logika bisnis pengiriman paket (`Shipment`).
 * Menjaga sinkronisasi antara status pengiriman (`SHIPPED`/`DELIVERED`) dan status pesanan (`Order`)
 * di dalam satu database transaction.
 */
@Injectable()
export class ShipmentsService {
    /**
     * Menyuntikkan repository Shipment untuk operasi baca/hapus dan `DataSource`
     * untuk menjalankan transaksi atomik antara tabel `shipments` dan `orders`.
     */
    constructor(
        @InjectRepository(Shipment)
        private readonly shipmentRepository: Repository<Shipment>,
        private readonly dataSource: DataSource
    ) {}

    /**
     * Mengambil seluruh data pengiriman beserta relasi pesanannya (`order`).
     */
    async findAll(): Promise<Shipment[]> {
        return await this.shipmentRepository.find({
            relations: {
                order: true,
            },
        });
    }

    /**
     * Mencari satu data pengiriman berdasarkan ID beserta data pesanannya.
     * Melempar `NotFoundException` (HTTP 404) jika tidak ditemukan.
     */
    async findById(id: string): Promise<Shipment> {
        const shipment = await this.shipmentRepository.findOne({
            where: { id },
            relations: {
                order: true,
            },
        });

        if (!shipment) {
            throw new NotFoundException(`Shipment ${id} tidak ditemukan`);
        }

        return shipment;
    }

    /**
     * Membuat catatan pengiriman baru untuk sebuah pesanan dan menyinkronkan status pesanan:
     * - `ShipmentStatus.SHIPPED` -> `OrderStatus.SHIPPED`
     * - `ShipmentStatus.DELIVERED` -> `OrderStatus.COMPLETED`
     */
    async create(shipmentData: CreateShipmentDto): Promise<Shipment> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Pastikan order yang akan dikirim ada di database
            const order = await manager.findOneBy(Order, {
                id: shipmentData.orderId,
            });
            if (!order) {
                throw new NotFoundException(
                    `Order ${shipmentData.orderId} tidak ditemukan`
                );
            }

            // 2. Cegah duplikasi pengiriman karena relasi Order <-> Shipment bersifat 1-to-1
            const existingShipment = await manager.findOneBy(Shipment, {
                orderId: shipmentData.orderId,
            });
            if (existingShipment) {
                throw new ConflictException(
                    `Order ${shipmentData.orderId} sudah memiliki data pengiriman`
                );
            }

            // 3. Tentukan status default (PENDING) dan isi otomatis timestamp `shippedAt` / `deliveredAt`
            const status = shipmentData.status ?? ShipmentStatus.PENDING;
            const shippedAt =
                status === ShipmentStatus.SHIPPED ||
                status === ShipmentStatus.DELIVERED
                    ? (shipmentData.shippedAt ?? new Date())
                    : (shipmentData.shippedAt ?? null);
            const deliveredAt =
                status === ShipmentStatus.DELIVERED
                    ? (shipmentData.deliveredAt ?? new Date())
                    : (shipmentData.deliveredAt ?? null);

            const newShipment = manager.create(Shipment, {
                orderId: shipmentData.orderId,
                courier: shipmentData.courier,
                trackingNumber: shipmentData.trackingNumber ?? null,
                status,
                shippedAt,
                deliveredAt,
            });

            const savedShipment = await manager.save(Shipment, newShipment);

            // 4. Sinkronkan status order sesuai status pengiriman
            if (status === ShipmentStatus.SHIPPED) {
                order.status = OrderStatus.SHIPPED;
                await manager.save(Order, order);
            } else if (status === ShipmentStatus.DELIVERED) {
                order.status = OrderStatus.COMPLETED;
                await manager.save(Order, order);
            }

            // Lampirkan objek order pada respons agar klien mendapat data lengkap
            savedShipment.order = order;
            return savedShipment;
        });
    }

    /**
     * Memperbarui data pengiriman (kurir, nomor resi, status, timestamp) berdasarkan ID
     * sekaligus menyinkronkan status pesanan dalam satu transaksi atomik.
     */
    async update(
        id: string,
        updateShipment: CreateShipmentDto
    ): Promise<Shipment> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Pastikan catatan pengiriman yang akan diperbarui ada
            const shipment = await manager.findOneBy(Shipment, { id });
            if (!shipment) {
                throw new NotFoundException(`Shipment ${id} tidak ditemukan`);
            }

            // 2. Pastikan order tujuan tersedia
            const order = await manager.findOneBy(Order, {
                id: updateShipment.orderId,
            });
            if (!order) {
                throw new NotFoundException(
                    `Order ${updateShipment.orderId} tidak ditemukan`
                );
            }

            // 3. Jika orderId berubah, pastikan order tujuan belum memiliki catatan pengiriman lain
            if (updateShipment.orderId !== shipment.orderId) {
                const duplicate = await manager.findOneBy(Shipment, {
                    orderId: updateShipment.orderId,
                });
                if (duplicate) {
                    throw new ConflictException(
                        `Order ${updateShipment.orderId} sudah memiliki data pengiriman`
                    );
                }
            }

            // 4. Hitung status terbaru serta isi otomatis `shippedAt` dan `deliveredAt` bila diperlukan
            const status = updateShipment.status ?? shipment.status;
            const shippedAt =
                status === ShipmentStatus.SHIPPED ||
                status === ShipmentStatus.DELIVERED
                    ? (updateShipment.shippedAt ??
                      shipment.shippedAt ??
                      new Date())
                    : (updateShipment.shippedAt ?? shipment.shippedAt);
            const deliveredAt =
                status === ShipmentStatus.DELIVERED
                    ? (updateShipment.deliveredAt ??
                      shipment.deliveredAt ??
                      new Date())
                    : (updateShipment.deliveredAt ?? shipment.deliveredAt);

            // 5. Gabungkan field baru ke entitas shipment lalu simpan ke database
            const updatedShipment = manager.merge(Shipment, shipment, {
                orderId: updateShipment.orderId,
                courier: updateShipment.courier,
                trackingNumber:
                    updateShipment.trackingNumber !== undefined
                        ? updateShipment.trackingNumber
                        : shipment.trackingNumber,
                status,
                shippedAt,
                deliveredAt,
            });

            const savedShipment = await manager.save(Shipment, updatedShipment);

            // 6. Sinkronkan status order sesuai perubahan status pengiriman
            if (status === ShipmentStatus.SHIPPED) {
                order.status = OrderStatus.SHIPPED;
                await manager.save(Order, order);
            } else if (status === ShipmentStatus.DELIVERED) {
                order.status = OrderStatus.COMPLETED;
                await manager.save(Order, order);
            }

            savedShipment.order = order;
            return savedShipment;
        });
    }

    /**
     * Menghapus catatan pengiriman secara permanen (hard delete) berdasarkan ID.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Pastikan data pengiriman ada sebelum dihapus
        await this.findById(id);

        await this.shipmentRepository.delete(id);

        return {
            message: `Shipment ${id} berhasil dihapus`,
            deletedId: id,
        };
    }
}
