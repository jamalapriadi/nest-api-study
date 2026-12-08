import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShipmentsController } from './shipments.controller.js';
import { ShipmentsService } from './shipments.service.js';
import { Shipment } from './entities/shipment.entity.js';

/**
 * Modul NestJS yang membungkus fitur manajemen pengiriman paket (Shipment).
 */
@Module({
  // Mendaftarkan entitas Shipment agar repository-nya dapat di-inject di ShipmentsService
  imports: [TypeOrmModule.forFeature([Shipment])],
  // Controller yang menangani endpoint HTTP `/shipments`
  controllers: [ShipmentsController],
  // Service yang mengelola logika pengiriman dan sinkronisasi status order
  providers: [ShipmentsService],
  // Mengekspor TypeOrmModule jika modul lain membutuhkan repository Shipment
  exports: [TypeOrmModule],
})
export class ShipmentsModule {}
