import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Book } from '../books/entities/books.entity.js';
import { OrderStatus } from '../config/enum.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderItem } from './entities/order-item.entity.js';
import { Order } from './entities/order.entity.js';

/**
 * Service yang mengelola logika bisnis pesanan (`Order`) dan detail itemnya (`OrderItem`).
 * Operasi tulis (create, update, remove) dibungkus dalam database transaction
 * agar perubahan tabel `orders`, `order_items`, dan stok pada tabel `books` selalu konsisten.
 */
@Injectable()
export class OrdersService {
    /**
     * Menyuntikkan repository Order untuk query baca, serta `DataSource`
     * untuk menjalankan database transaction (`dataSource.transaction`).
     */
    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        private readonly dataSource: DataSource
    ) {}

    /**
     * Mengambil seluruh data pesanan beserta relasi pelanggan (`customer`)
     * dan detail item pesanan (`items` beserta data `book` masing-masing).
     */
    async findAll(): Promise<Order[]> {
        return await this.orderRepository.find({
            // Nested relations: ambil order -> customer, serta order -> items -> book
            relations: {
                customer: true,
                items: {
                    book: true,
                },
            },
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Mencari satu pesanan berdasarkan ID beserta data pelanggan dan item bukunya.
     * Melempar `NotFoundException` (HTTP 404) jika pesanan tidak ditemukan.
     */
    async findById(id: string): Promise<Order> {
        const order = await this.orderRepository.findOne({
            where: { id },
            relations: {
                customer: true,
                items: {
                    book: true,
                },
            },
        });

        if (!order) {
            throw new NotFoundException(`Order ${id} tidak ditemukan`);
        }

        return order;
    }

    /**
     * Membuat pesanan baru beserta detail item (`order_items`) dan mengurangi stok buku
     * dalam satu transaksi atomik. Jika salah satu langkah gagal, seluruh perubahan di-rollback.
     */
    async create(orderData: CreateOrderDto): Promise<Order> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Pastikan pelanggan (customer) yang membuat pesanan benar-benar ada
            const customer = await manager.findOneBy(Customer, {
                id: orderData.customerId,
            });
            if (!customer) {
                throw new NotFoundException(
                    `Customer ${orderData.customerId} tidak ditemukan`
                );
            }

            // 2. Agregasi total jumlah (quantity) per bookId jika buku yang sama muncul lebih dari sekali
            const requestedQuantities = new Map<string, number>();
            for (const item of orderData.items) {
                requestedQuantities.set(
                    item.bookId,
                    (requestedQuantities.get(item.bookId) ?? 0) + item.quantity
                );
            }

            // 3. Kunci baris buku dengan `pessimistic_write` (SELECT ... FOR UPDATE) secara terurut
            //    agar aman dari race condition saat stok berkurang dan mencegah deadlock
            const books = new Map<string, Book>();
            for (const [bookId, quantity] of [...requestedQuantities].sort(
                ([a], [b]) => a.localeCompare(b)
            )) {
                const book = await manager.findOne(Book, {
                    where: { id: bookId },
                    lock: { mode: 'pessimistic_write' },
                });

                if (!book) {
                    throw new NotFoundException(`Buku ${bookId} tidak ditemukan`);
                }
                if (!book.isAvailable) {
                    throw new BadRequestException(`Buku ${bookId} tidak tersedia`);
                }
                if (book.stock < quantity) {
                    throw new BadRequestException(
                        `Stok buku ${bookId} tidak cukup`
                    );
                }

                books.set(bookId, book);
            }

            // 4. Buat dan simpan header pesanan ke tabel `orders` (totalAmount sementara 0)
            const order = manager.create(Order, {
                customerId: orderData.customerId,
                orderNumber: orderData.orderNumber,
                status: OrderStatus.PENDING,
                totalAmount: 0,
                shippingRecipientName: orderData.shippingRecipientName,
                shippingPhone: orderData.shippingPhone,
                shippingAddress: orderData.shippingAddress,
                shippingCity: orderData.shippingCity,
                shippingPostalCode: orderData.shippingPostalCode,
            });
            const savedOrder = await manager.save(Order, order);

            // 5. Hitung subtotal & total dalam satuan sen (integer) untuk menghindari galat floating-point,
            //    lalu simpan snapshot harga buku ke tabel `order_items`
            let totalAmountInCents = 0;
            const orderItems = orderData.items.map((item) => {
                const book = books.get(item.bookId);
                if (!book) {
                    throw new NotFoundException(
                        `Buku ${item.bookId} tidak ditemukan`
                    );
                }

                const priceInCents = Math.round(Number(book.price) * 100);
                const subtotalInCents = priceInCents * item.quantity;
                totalAmountInCents += subtotalInCents;

                return manager.create(OrderItem, {
                    orderId: savedOrder.id,
                    bookId: book.id,
                    quantity: item.quantity,
                    price: priceInCents / 100,
                    subtotal: subtotalInCents / 100,
                });
            });

            const savedItems = await manager.save(OrderItem, orderItems);

            // 6. Kurangi stok setiap buku sesuai jumlah yang dipesan
            for (const [bookId, quantity] of requestedQuantities) {
                const book = books.get(bookId);
                if (!book) {
                    throw new NotFoundException(`Buku ${bookId} tidak ditemukan`);
                }

                book.stock -= quantity;
                await manager.save(Book, book);
            }

            // 7. Perbarui kolom totalAmount pada header order berdasarkan hasil penjumlahan item
            savedOrder.totalAmount = totalAmountInCents / 100;
            savedOrder.items = savedItems;
            return await manager.save(Order, savedOrder);
        });
    }

    /**
     * Memperbarui pesanan beserta daftar itemnya dan menyesuaikan kembali stok buku
     * (mengembalikan stok item lama lalu mengurangi stok item baru) dalam satu transaksi atomik.
     */
    async update(id: string, updateOrder: CreateOrderDto): Promise<Order> {
        return await this.dataSource.transaction(async (manager) => {
            // 1. Cari pesanan yang akan diubah beserta daftar item lamanya
            const existingOrder = await manager.findOne(Order, {
                where: { id },
                relations: { items: true },
            });
            if (!existingOrder) {
                throw new NotFoundException(`Order ${id} tidak ditemukan`);
            }

            // 2. Pastikan pelanggan yang dituju tersedia di database
            const customer = await manager.findOneBy(Customer, {
                id: updateOrder.customerId,
            });
            if (!customer) {
                throw new NotFoundException(
                    `Customer ${updateOrder.customerId} tidak ditemukan`
                );
            }

            // 3. Rekap total quantity lama (dari database) dan quantity baru (dari request) per bookId
            const oldQuantities = new Map<string, number>();
            for (const item of existingOrder.items ?? []) {
                oldQuantities.set(
                    item.bookId,
                    (oldQuantities.get(item.bookId) ?? 0) + item.quantity
                );
            }

            const newQuantities = new Map<string, number>();
            for (const item of updateOrder.items) {
                newQuantities.set(
                    item.bookId,
                    (newQuantities.get(item.bookId) ?? 0) + item.quantity
                );
            }

            // 4. Gabungkan seluruh ID buku lama & baru, urutkan secara konsisten untuk mencegah deadlock,
            //    lalu kunci barisnya dengan `pessimistic_write`
            const allBookIds = [
                ...new Set([...oldQuantities.keys(), ...newQuantities.keys()]),
            ].sort((a, b) => a.localeCompare(b));

            const books = new Map<string, Book>();
            for (const bookId of allBookIds) {
                const book = await manager.findOne(Book, {
                    where: { id: bookId },
                    lock: { mode: 'pessimistic_write' },
                });

                if (!book) {
                    // Hanya error jika buku yang tidak ditemukan diminta pada daftar item baru
                    if (newQuantities.has(bookId)) {
                        throw new NotFoundException(
                            `Buku ${bookId} tidak ditemukan`
                        );
                    }
                    continue;
                }

                books.set(bookId, book);
            }

            // 5. Kembalikan stok dari item pesanan lama terlebih dahulu
            for (const [bookId, oldQty] of oldQuantities) {
                const book = books.get(bookId);
                if (book) {
                    book.stock += oldQty;
                }
            }

            // 6. Validasi ketersediaan & kecukupan stok, lalu kurangi stok untuk item pesanan baru
            for (const [bookId, newQty] of newQuantities) {
                const book = books.get(bookId);
                if (!book) {
                    throw new NotFoundException(`Buku ${bookId} tidak ditemukan`);
                }
                if (!book.isAvailable) {
                    throw new BadRequestException(`Buku ${bookId} tidak tersedia`);
                }
                if (book.stock < newQty) {
                    throw new BadRequestException(
                        `Stok buku ${bookId} tidak cukup`
                    );
                }

                book.stock -= newQty;
            }

            // 7. Simpan perubahan stok seluruh buku yang terlibat ke database
            for (const book of books.values()) {
                await manager.save(Book, book);
            }

            // 8. Hapus seluruh item pesanan lama lalu simpan daftar item pesanan yang baru
            await manager.delete(OrderItem, { orderId: id });

            let totalAmountInCents = 0;
            const newOrderItems = updateOrder.items.map((item) => {
                const book = books.get(item.bookId);
                if (!book) {
                    throw new NotFoundException(
                        `Buku ${item.bookId} tidak ditemukan`
                    );
                }

                // Hitung ulang harga & subtotal dalam satuan sen agar akurat
                const priceInCents = Math.round(Number(book.price) * 100);
                const subtotalInCents = priceInCents * item.quantity;
                totalAmountInCents += subtotalInCents;

                return manager.create(OrderItem, {
                    orderId: id,
                    bookId: book.id,
                    quantity: item.quantity,
                    price: priceInCents / 100,
                    subtotal: subtotalInCents / 100,
                });
            });

            const savedItems = await manager.save(OrderItem, newOrderItems);

            // 9. Perbarui seluruh atribut header order (alamat pengiriman, status, dan totalAmount baru)
            existingOrder.customerId = updateOrder.customerId;
            existingOrder.orderNumber = updateOrder.orderNumber;
            existingOrder.status = updateOrder.status ?? existingOrder.status;
            existingOrder.shippingRecipientName =
                updateOrder.shippingRecipientName;
            existingOrder.shippingPhone = updateOrder.shippingPhone;
            existingOrder.shippingAddress = updateOrder.shippingAddress;
            existingOrder.shippingCity = updateOrder.shippingCity;
            existingOrder.shippingPostalCode = updateOrder.shippingPostalCode;
            existingOrder.totalAmount = totalAmountInCents / 100;
            existingOrder.items = savedItems;

            return await manager.save(Order, existingOrder);
        });
    }

    /**
     * Menghapus pesanan beserta seluruh itemnya secara permanen dan mengembalikan
     * stok buku yang sebelumnya dipesan dalam satu transaksi atomik.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        return await this.dataSource.transaction(async (manager) => {
            const existingOrder = await manager.findOne(Order, {
                where: { id },
                relations: { items: true },
            });

            if (!existingOrder) {
                throw new NotFoundException(`Order ${id} tidak ditemukan`);
            }

            // Rekap jumlah stok yang perlu dikembalikan untuk setiap buku
            const restoreQuantities = new Map<string, number>();
            for (const item of existingOrder.items ?? []) {
                restoreQuantities.set(
                    item.bookId,
                    (restoreQuantities.get(item.bookId) ?? 0) + item.quantity
                );
            }

            // Kunci baris buku secara terurut lalu tambahkan kembali stoknya
            for (const [bookId, quantity] of [...restoreQuantities].sort(
                ([a], [b]) => a.localeCompare(b)
            )) {
                const book = await manager.findOne(Book, {
                    where: { id: bookId },
                    lock: { mode: 'pessimistic_write' },
                });

                if (book) {
                    book.stock += quantity;
                    await manager.save(Book, book);
                }
            }

            // Hapus child (order_items) terlebih dahulu, lalu hapus parent (orders)
            await manager.delete(OrderItem, { orderId: id });
            await manager.delete(Order, id);

            return {
                message: `Order ${id} berhasil dihapus`,
                deletedId: id,
            };
        });
    }
}
