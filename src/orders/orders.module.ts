import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';

/**
 * Modul NestJS yang membungkus fitur manajemen pesanan (Order) dan item pesanan (OrderItem).
 */
@Module({
  // Mendaftarkan entitas Order dan OrderItem agar repository-nya tersedia di modul ini
  imports: [TypeOrmModule.forFeature([Order, OrderItem])],
  // Controller yang menangani endpoint HTTP `/orders`
  controllers: [OrdersController],
  // Service yang menangani logika transaksi pesanan
  providers: [OrdersService],
  // Mengekspor TypeOrmModule agar modul lain (Payments/Shipments) dapat memakai repository Order
  exports: [TypeOrmModule],
})
export class OrdersModule {}
