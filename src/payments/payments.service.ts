import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { OrderStatus, PaymentStatus } from '../config/enum.js';
import { Order } from '../orders/entities/order.entity.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { Payment } from './entities/payment.entity.js';

/**
 * Service yang mengelola logika bisnis pembayaran (`Payment`).
 * Bertanggung jawab menjaga konsistensi antara status pembayaran dan status pesanan (`Order`)
 * menggunakan database transaction.
 */
@Injectable()
export class PaymentsService {
    /**
     * Menyuntikkan repository Payment untuk operasi baca/hapus dan `DataSource`
     * untuk menjalankan transaksi atomik antara tabel `payments` dan `orders`.
     */
    constructor(
        @InjectRepository(Payment)
        private readonly paymentRepository: Repository<Payment>,
        private readonly dataSource: DataSource
    ) {}

    /**
     * Mengambil seluruh data pembayaran beserta relasi pesanannya (`order`),
     * diurutkan dari yang terbaru.
     */
    async findAll(): Promise<Payment[]> {
        return await this.paymentRepository.find({
            relations: {
                order: true,
            },
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Mencari satu data pembayaran berdasarkan ID beserta data pesanannya.
     * Melempar `NotFoundException` (HTTP 404) jika tidak ditemukan.
     */
    async findById(id: string): Promise<Payment> {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: {
                order: true,
            },
        });

        if (!payment) {
            throw new NotFoundException(`Payment ${id} tidak ditemukan`);
        }

        return payment;
    }

    /**
     * Membuat catatan pembayaran baru untuk sebuah pesanan dan menyinkronkan status pesanan
     * dalam satu transaksi. Jika status pembayaran langsung `PAID`, status order diubah ke `PAID`.
     */
    async create(paymentData: CreatePaymentDto): Promise<Payment> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Pastikan order yang akan dibayar ada di database
            const order = await manager.findOneBy(Order, {
                id: paymentData.orderId,
            });
            if (!order) {
                throw new NotFoundException(
                    `Order ${paymentData.orderId} tidak ditemukan`
                );
            }

            // 2. Cegah duplikasi pembayaran karena relasi Order <-> Payment bersifat 1-to-1
            const existingPayment = await manager.findOneBy(Payment, {
                orderId: paymentData.orderId,
            });
            if (existingPayment) {
                throw new ConflictException(
                    `Order ${paymentData.orderId} sudah memiliki data pembayaran`
                );
            }

            // 3. Tentukan status default (PENDING) dan isi waktu bayar (paidAt) otomatis jika PAID
            const status = paymentData.status ?? PaymentStatus.PENDING;
            const paidAt =
                status === PaymentStatus.PAID
                    ? (paymentData.paidAt ?? new Date())
                    : (paymentData.paidAt ?? null);

            // Jika `amount` tidak dikirim di body, otomatis gunakan `order.totalAmount`
            const newPayment = manager.create(Payment, {
                orderId: paymentData.orderId,
                paymentMethod: paymentData.paymentMethod,
                amount: paymentData.amount ?? Number(order.totalAmount),
                status,
                paidAt,
            });

            const savedPayment = await manager.save(Payment, newPayment);

            // 4. Sinkronkan status order menjadi PAID apabila pembayaran sudah lunas
            if (status === PaymentStatus.PAID) {
                order.status = OrderStatus.PAID;
                await manager.save(Order, order);
            }

            // Lampirkan objek order pada respons agar klien langsung mendapat data lengkap
            savedPayment.order = order;
            return savedPayment;
        });
    }

    /**
     * Memperbarui data pembayaran berdasarkan ID sekaligus menyinkronkan status pesanan:
     * - `PaymentStatus.PAID` -> `OrderStatus.PAID`
     * - `PaymentStatus.REFUNDED` -> `OrderStatus.CANCELLED`
     */
    async update(id: string, updatePayment: CreatePaymentDto): Promise<Payment> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Pastikan data pembayaran yang akan diubah ada
            const payment = await manager.findOneBy(Payment, { id });
            if (!payment) {
                throw new NotFoundException(`Payment ${id} tidak ditemukan`);
            }

            // 2. Pastikan order tujuan tersedia
            const order = await manager.findOneBy(Order, {
                id: updatePayment.orderId,
            });
            if (!order) {
                throw new NotFoundException(
                    `Order ${updatePayment.orderId} tidak ditemukan`
                );
            }

            // 3. Jika orderId diganti, pastikan order baru belum memiliki catatan pembayaran lain
            if (updatePayment.orderId !== payment.orderId) {
                const duplicate = await manager.findOneBy(Payment, {
                    orderId: updatePayment.orderId,
                });
                if (duplicate) {
                    throw new ConflictException(
                        `Order ${updatePayment.orderId} sudah memiliki data pembayaran`
                    );
                }
            }

            // 4. Hitung status terbaru dan waktu pelunasan (`paidAt`)
            const status = updatePayment.status ?? payment.status;
            const paidAt =
                status === PaymentStatus.PAID
                    ? (updatePayment.paidAt ?? payment.paidAt ?? new Date())
                    : (updatePayment.paidAt ?? payment.paidAt);

            // 5. Gabungkan perubahan ke entitas pembayaran lalu simpan
            const updatedPayment = manager.merge(Payment, payment, {
                orderId: updatePayment.orderId,
                paymentMethod: updatePayment.paymentMethod,
                amount: updatePayment.amount ?? payment.amount,
                status,
                paidAt,
            });

            const savedPayment = await manager.save(Payment, updatedPayment);

            // 6. Sinkronkan status order berdasarkan status pembayaran terbaru
            if (status === PaymentStatus.PAID) {
                order.status = OrderStatus.PAID;
                await manager.save(Order, order);
            } else if (status === PaymentStatus.REFUNDED) {
                order.status = OrderStatus.CANCELLED;
                await manager.save(Order, order);
            }

            savedPayment.order = order;
            return savedPayment;
        });
    }

    /**
     * Menghapus catatan pembayaran secara permanen (hard delete) berdasarkan ID.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Pastikan data pembayaran ada sebelum dihapus
        await this.findById(id);

        await this.paymentRepository.delete(id);

        return {
            message: `Payment ${id} berhasil dihapus`,
            deletedId: id,
        };
    }
}
