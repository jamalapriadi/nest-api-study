import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

/**
 * Controller untuk menangani seluruh request HTTP terkait pembayaran (Payment).
 * Semua endpoint di dalam class ini memiliki awalan rute `/payments`
 * dan dilindungi oleh JwtAuthGuard + PermissionsGuard.
 */
@Controller('payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PaymentsController {
    /**
     * Menyuntikkan PaymentsService untuk memproses logika pembayaran dan sinkronisasi order.
     */
    constructor(
        private readonly paymentsService: PaymentsService
    ) {}

    /**
     * Endpoint `GET /payments`
     * Mengambil daftar seluruh catatan pembayaran beserta data pesanannya.
     */
    @Get()
    @RequirePermissions('payment.view')
    findAll() {
        return this.paymentsService.findAll();
    }

    /**
     * Endpoint `GET /payments/:id`
     * Mengambil detail satu catatan pembayaran berdasarkan ID (UUID).
     */
    @Get(':id')
    @RequirePermissions('payment.view')
    findOne(@Param('id') id: string) {
        return this.paymentsService.findById(id);
    }

    /**
     * Endpoint `POST /payments`
     * Mencatat pembayaran baru untuk suatu pesanan dan menyinkronkan status pesanan.
     */
    @Post()
    @RequirePermissions('payment.create')
    create(@Body() payment: CreatePaymentDto) {
        return this.paymentsService.create(payment);
    }

    /**
     * Endpoint `PUT /payments/:id`
     * Memperbarui data/status pembayaran (misal dari PENDING ke PAID atau REFUNDED).
     */
    @Put(':id')
    @RequirePermissions('payment.edit')
    update(@Param('id') id: string, @Body() updatePayment: CreatePaymentDto) {
        return this.paymentsService.update(id, updatePayment);
    }

    /**
     * Endpoint `DELETE /payments/:id`
     * Menghapus catatan pembayaran berdasarkan ID.
     */
    @Delete(':id')
    @RequirePermissions('payment.delete')
    remove(@Param('id') id: string) {
        return this.paymentsService.remove(id);
    }
}
