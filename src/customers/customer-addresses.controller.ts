import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CustomerAddressesService } from './customer-addresses.service.js';
import { CreateCustomerAddressDto } from './dto/create-customer-address.dto.js';

/**
 * Controller untuk mengelola alamat pengiriman milik pelanggan tertentu (nested resource).
 * Semua endpoint memiliki awalan rute `/customers/:customerId/addresses`
 * dan dilindungi oleh JwtAuthGuard + PermissionsGuard.
 */
@Controller('customers/:customerId/addresses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomerAddressesController {
    /**
     * Menyuntikkan CustomerAddressesService untuk menangani operasi CRUD alamat pelanggan.
     */
    constructor(
        private readonly customerAddressesService: CustomerAddressesService
    ) {}

    /**
     * Endpoint `GET /customers/:customerId/addresses`
     * Mengambil semua daftar alamat yang dimiliki oleh pelanggan dengan ID `customerId`.
     */
    @Get()
    @RequirePermissions('customer_address.view')
    findAll(@Param('customerId') customerId: string) {
        return this.customerAddressesService.findAll(customerId);
    }

    /**
     * Endpoint `GET /customers/:customerId/addresses/:id`
     * Mengambil detail satu alamat berdasarkan `customerId` dan ID alamat (`id`).
     */
    @Get(':id')
    @RequirePermissions('customer_address.view')
    findOne(
        @Param('customerId') customerId: string,
        @Param('id') id: string
    ) {
        return this.customerAddressesService.findById(customerId, id);
    }

    /**
     * Endpoint `POST /customers/:customerId/addresses`
     * Menambahkan alamat baru untuk pelanggan dengan ID `customerId`.
     */
    @Post()
    @RequirePermissions('customer_address.create')
    create(
        @Param('customerId') customerId: string,
        @Body() address: CreateCustomerAddressDto
    ) {
        return this.customerAddressesService.create(customerId, address);
    }

    /**
     * Endpoint `PUT /customers/:customerId/addresses/:id`
     * Memperbarui data alamat tertentu milik pelanggan `customerId`.
     */
    @Put(':id')
    @RequirePermissions('customer_address.edit')
    update(
        @Param('customerId') customerId: string,
        @Param('id') id: string,
        @Body() updateAddress: CreateCustomerAddressDto
    ) {
        return this.customerAddressesService.update(
            customerId,
            id,
            updateAddress
        );
    }

    /**
     * Endpoint `DELETE /customers/:customerId/addresses/:id`
     * Menghapus alamat tertentu milik pelanggan `customerId`.
     */
    @Delete(':id')
    @RequirePermissions('customer_address.delete')
    remove(
        @Param('customerId') customerId: string,
        @Param('id') id: string
    ) {
        return this.customerAddressesService.remove(customerId, id);
    }
}
