import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CustomersService } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';

/**
 * Controller untuk menangani seluruh request HTTP terkait data pelanggan (Customer).
 * Semua endpoint di dalam class ini memiliki awalan rute `/customers`
 * dan dilindungi oleh JwtAuthGuard + PermissionsGuard.
 */
@Controller('customers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomersController {
    /**
     * Menyuntikkan (dependency injection) CustomersService agar controller
     * dapat meneruskan proses logika bisnis ke layer service.
     */
    constructor(
        private readonly customersService: CustomersService
    ) {}

    /**
     * Endpoint `GET /customers`
     * Mengambil daftar seluruh data pelanggan beserta alamatnya.
     */
    @Get()
    @RequirePermissions('customer.view')
    findAll() {
        return this.customersService.findAll();
    }

    /**
     * Endpoint `GET /customers/:id`
     * Mengambil detail satu pelanggan berdasarkan ID (UUID) dari parameter URL.
     */
    @Get(':id')
    @RequirePermissions('customer.view')
    findOne(@Param('id') id: string) {
        return this.customersService.findById(id);
    }

    /**
     * Endpoint `POST /customers`
     * Membuat dan menyimpan data pelanggan baru dari request body.
     */
    @Post()
    @RequirePermissions('customer.create')
    create(@Body() customer: CreateCustomerDto) {
        return this.customersService.create(customer);
    }

    /**
     * Endpoint `PUT /customers/:id`
     * Memperbarui data pelanggan berdasarkan ID dengan payload dari request body.
     */
    @Put(':id')
    @RequirePermissions('customer.edit')
    update(@Param('id') id: string, @Body() updateCustomer: CreateCustomerDto) {
        return this.customersService.update(id, updateCustomer);
    }

    /**
     * Endpoint `DELETE /customers/:id`
     * Menghapus data pelanggan berdasarkan ID (soft delete).
     */
    @Delete(':id')
    @RequirePermissions('customer.delete')
    remove(@Param('id') id: string) {
        return this.customersService.remove(id);
    }
}
