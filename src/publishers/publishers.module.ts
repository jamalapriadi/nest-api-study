import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PublishersController } from './publishers.controller.js';
import { PublishersService } from './publishers.service.js';
import { Publisher } from './entities/publishers.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan penerbit buku (Publishers).
 * Mendaftarkan entity Publisher bersama controller dan service-nya.
 */
@Module({
  // Daftarkan entity Publisher ke TypeORM agar repository-nya bisa di-inject
  imports: [TypeOrmModule.forFeature([Publisher])],
  controllers: [PublishersController],
  providers: [PublishersService],
  // Ekspor TypeOrmModule agar modul lain dapat menggunakan repository Publisher
  exports: [TypeOrmModule],
})
export class PublishersModule {}
