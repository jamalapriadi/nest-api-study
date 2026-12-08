import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCustomerAddressDto } from './dto/create-customer-address.dto.js';
import { CustomerAddress } from './entities/customer-address.entity.js';
import { Customer } from './entities/customer.entity.js';

/**
 * Service yang mengelola logika bisnis dan akses database untuk alamat pelanggan (`CustomerAddress`).
 * Setiap operasi memastikan bahwa pelanggan pemilik alamat benar-benar ada di database.
 */
@Injectable()
export class CustomerAddressesService {
    /**
     * Menyuntikkan repository CustomerAddress untuk CRUD alamat,
     * serta repository Customer untuk memvalidasi keberadaan pelanggan.
     */
    constructor(
        @InjectRepository(CustomerAddress)
        private readonly customerAddressRepository: Repository<CustomerAddress>,
        @InjectRepository(Customer)
        private readonly customerRepository: Repository<Customer>
    ) {}

    /**
     * Mengambil seluruh daftar alamat milik pelanggan tertentu,
     * diurutkan dari yang paling baru dibuat.
     */
    async findAll(customerId: string): Promise<CustomerAddress[]> {
        // Validasi terlebih dahulu agar tidak mengembalikan array kosong untuk customer yang tidak ada
        await this.ensureCustomerExists(customerId);

        return await this.customerAddressRepository.find({
            where: { customerId },
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Mengambil detail satu alamat berdasarkan `id` dan `customerId`.
     * Pencocokan ganda (`id` + `customerId`) mencegah akses alamat milik pelanggan lain.
     */
    async findById(customerId: string, id: string): Promise<CustomerAddress> {
        await this.ensureCustomerExists(customerId);

        const address = await this.customerAddressRepository.findOneBy({
            id,
            customerId
        });

        if (!address) {
            throw new NotFoundException(
                `Alamat ${id} tidak ditemukan untuk customer ${customerId}`
            );
        }

        return address;
    }

    /**
     * Menambahkan alamat pengiriman baru untuk pelanggan dengan ID `customerId`.
     */
    async create(
        customerId: string,
        address: CreateCustomerAddressDto
    ): Promise<CustomerAddress> {
        await this.ensureCustomerExists(customerId);

        // Membentuk entitas baru dengan memetakan field dari DTO dan menyertakan customerId
        const newAddress = this.customerAddressRepository.create({
            customerId,
            recipientName: address.recipientName,
            phone: address.phone,
            address: address.address,
            city: address.city,
            postalCode: address.postalCode
        });

        return await this.customerAddressRepository.save(newAddress);
    }

    /**
     * Memperbarui data alamat yang sudah ada milik pelanggan tertentu.
     */
    async update(
        customerId: string,
        id: string,
        updateAddress: CreateCustomerAddressDto
    ): Promise<CustomerAddress> {
        // Pastikan alamat ada dan memang milik customer tersebut
        const address = await this.findById(customerId, id);

        // Gabungkan field baru dari DTO ke entitas alamat yang sudah ditemukan
        const updatedAddress = this.customerAddressRepository.merge(
            address,
            updateAddress
        );

        return await this.customerAddressRepository.save(updatedAddress);
    }

    /**
     * Menghapus alamat secara permanen (hard delete) dari tabel `customer_addresses`.
     */
    async remove(
        customerId: string,
        id: string
    ): Promise<{ message: string; deletedId: string }> {
        // Pastikan alamat ada dan memang milik customer tersebut sebelum dihapus
        await this.findById(customerId, id);

        // Hapus baris alamat dari database secara permanen
        await this.customerAddressRepository.delete(id);

        return {
            message: `Alamat ${id} berhasil dihapus`,
            deletedId: id
        };
    }

    /**
     * Method pembantu (helper) internal untuk memastikan data pelanggan ada di database.
     * Melempar `NotFoundException` (HTTP 404) jika tidak ditemukan.
     */
    private async ensureCustomerExists(customerId: string): Promise<void> {
        const customer = await this.customerRepository.findOneBy({
            id: customerId
        });

        if (!customer) {
            throw new NotFoundException(
                `Customer ${customerId} tidak ditemukan`
            );
        }
    }
}
