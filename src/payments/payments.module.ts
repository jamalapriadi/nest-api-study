import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { Payment } from './entities/payment.entity.js';

/**
 * Modul NestJS yang membungkus fitur manajemen pembayaran (Payment).
 */
@Module({
  // Mendaftarkan entitas Payment agar repository-nya dapat di-inject di PaymentsService
  imports: [TypeOrmModule.forFeature([Payment])],
  // Controller yang menangani endpoint HTTP `/payments`
  controllers: [PaymentsController],
  // Service yang mengelola logika pembayaran dan sinkronisasi status order
  providers: [PaymentsService],
  // Mengekspor TypeOrmModule jika modul lain membutuhkan repository Payment
  exports: [TypeOrmModule],
})
export class PaymentsModule {}
