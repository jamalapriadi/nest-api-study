import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

/**
 * Controller untuk menangani seluruh request HTTP terkait pesanan (Order).
 * Semua endpoint di dalam class ini memiliki awalan rute `/orders`
 * dan dilindungi oleh JwtAuthGuard + PermissionsGuard.
 */
@Controller('orders')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrdersController {
    /**
     * Menyuntikkan OrdersService agar controller dapat mendelegasikan proses
     * transaksi pesanan ke layer service.
     */
    constructor(
        private readonly ordersService: OrdersService
    ) {}

    /**
     * Endpoint `GET /orders`
     * Mengambil daftar seluruh pesanan beserta data pelanggan dan item bukunya.
     */
    @Get()
    @RequirePermissions('order.view')
    findAll() {
        return this.ordersService.findAll();
    }

    /**
     * Endpoint `GET /orders/:id`
     * Mengambil detail satu pesanan berdasarkan ID (UUID) dari parameter URL.
     */
    @Get(':id')
    @RequirePermissions('order.view')
    findOne(@Param('id') id: string) {
        return this.ordersService.findById(id);
    }

    /**
     * Endpoint `POST /orders`
     * Membuat pesanan baru beserta detail item (`order_items`) sekaligus mengurangi stok buku.
     */
    @Post()
    @RequirePermissions('order.create')
    create(@Body() order: CreateOrderDto) {
        return this.ordersService.create(order);
    }

    /**
     * Endpoint `PUT /orders/:id`
     * Memperbarui data pesanan, mengganti daftar item, dan menyesuaikan stok buku.
     */
    @Put(':id')
    @RequirePermissions('order.edit')
    update(@Param('id') id: string, @Body() updateOrder: CreateOrderDto) {
        return this.ordersService.update(id, updateOrder);
    }

    /**
     * Endpoint `DELETE /orders/:id`
     * Menghapus pesanan beserta itemnya dan mengembalikan stok buku yang sempat dipesan.
     */
    @Delete(':id')
    @RequirePermissions('order.delete')
    remove(@Param('id') id: string) {
        return this.ordersService.remove(id);
    }
}
