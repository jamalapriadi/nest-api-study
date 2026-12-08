import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { Customer } from './entities/customer.entity.js';

/**
 * Service yang mengelola logika bisnis dan akses database untuk entitas Customer.
 * Menggunakan TypeORM Repository untuk operasi CRUD ke tabel `customers`.
 */
@Injectable()
export class CustomersService {
    /**
     * Menyuntikkan repository TypeORM untuk entitas Customer.
     */
    constructor(
        @InjectRepository(Customer)
        private readonly customerRepository: Repository<Customer>
    ) {}

    /**
     * Mengambil semua data pelanggan beserta relasi alamatnya,
     * diurutkan dari yang paling baru dibuat (`createdAt` DESC).
     */
    async findAll(): Promise<Customer[]> {
        return await this.customerRepository.find({
            // Ikut mengambil data relasi alamat (JOIN dengan tabel customer_addresses)
            relations: { addresses: true },
            // Urutkan dari data terbaru ke terlama
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Mencari satu data pelanggan berdasarkan ID beserta daftar alamatnya.
     * Melempar `NotFoundException` (HTTP 404) jika pelanggan tidak ditemukan.
     */
    async findById(id: string): Promise<Customer> {
        const customer = await this.customerRepository.findOne({
            where: { id },
            relations: { addresses: true }
        });

        // Validasi jika data tidak ada di database
        if (!customer) {
            throw new NotFoundException(`Customer ${id} tidak ditemukan`);
        }

        return customer;
    }

    /**
     * Membuat instance entitas Customer baru dari DTO lalu menyimpannya ke database.
     */
    async create(customer: CreateCustomerDto): Promise<Customer> {
        // `create()` hanya membentuk objek entitas di memori (belum masuk database)
        const newCustomer = this.customerRepository.create(customer);

        // `save()` mengeksekusi query INSERT ke database
        return await this.customerRepository.save(newCustomer);
    }

    /**
     * Memperbarui data pelanggan berdasarkan ID.
     * Menggabungkan data lama dengan data baru menggunakan `merge()` sebelum disimpan.
     */
    async update(id: string, updateCustomer: CreateCustomerDto): Promise<Customer> {
        // Pastikan pelanggan ada terlebih dahulu (otomatis 404 jika tidak ada)
        const customer = await this.findById(id);

        // Gabungkan perubahan dari DTO ke entitas yang sudah ada
        const updatedCustomer = this.customerRepository.merge(
            customer,
            updateCustomer
        );

        return await this.customerRepository.save(updatedCustomer);
    }

    /**
     * Menghapus data pelanggan secara lunak (soft delete).
     * Data tidak benar-benar dihapus dari tabel, melainkan kolom `deleted_at` diisi waktu saat ini.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Pastikan pelanggan yang akan dihapus benar-benar ada
        await this.findById(id);

        // Tandai data sebagai terhapus menggunakan kolom @DeleteDateColumn
        await this.customerRepository.softDelete(id);

        return {
            message: `Customer ${id} berhasil dihapus`,
            deletedId: id
        };
    }
}
