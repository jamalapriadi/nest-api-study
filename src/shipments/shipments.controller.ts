import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { ShipmentsService } from './shipments.service.js';
import { CreateShipmentDto } from './dto/create-shipment.dto.js';

/**
 * Controller untuk menangani seluruh request HTTP terkait pengiriman paket (Shipment).
 * Semua endpoint di dalam class ini memiliki awalan rute `/shipments`
 * dan dilindungi oleh JwtAuthGuard + PermissionsGuard.
 */
@Controller('shipments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ShipmentsController {
    /**
     * Menyuntikkan ShipmentsService untuk memproses logika pengiriman dan sinkronisasi order.
     */
    constructor(
        private readonly shipmentsService: ShipmentsService
    ) {}

    /**
     * Endpoint `GET /shipments`
     * Mengambil daftar seluruh data pengiriman beserta pesanannya.
     */
    @Get()
    @RequirePermissions('shipment.view')
    findAll() {
        return this.shipmentsService.findAll();
    }

    /**
     * Endpoint `GET /shipments/:id`
     * Mengambil detail satu data pengiriman berdasarkan ID (UUID).
     */
    @Get(':id')
    @RequirePermissions('shipment.view')
    findOne(@Param('id') id: string) {
        return this.shipmentsService.findById(id);
    }

    /**
     * Endpoint `POST /shipments`
     * Mencatat pengiriman baru untuk sebuah pesanan dan menyinkronkan status pesanan.
     */
    @Post()
    @RequirePermissions('shipment.create')
    create(@Body() shipment: CreateShipmentDto) {
        return this.shipmentsService.create(shipment);
    }

    /**
     * Endpoint `PUT /shipments/:id`
     * Memperbarui data/status pengiriman (misal menambahkan nomor resi atau mengubah status ke SHIPPED/DELIVERED).
     */
    @Put(':id')
    @RequirePermissions('shipment.edit')
    update(@Param('id') id: string, @Body() updateShipment: CreateShipmentDto) {
        return this.shipmentsService.update(id, updateShipment);
    }

    /**
     * Endpoint `DELETE /shipments/:id`
     * Menghapus catatan pengiriman berdasarkan ID.
     */
    @Delete(':id')
    @RequirePermissions('shipment.delete')
    remove(@Param('id') id: string) {
        return this.shipmentsService.remove(id);
    }
}
