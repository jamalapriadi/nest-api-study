import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { Category } from './entities/categories.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan kategori buku (Categories).
 * Mendaftarkan entity Category bersama controller dan service-nya.
 */
@Module({
  // Daftarkan entity Category ke TypeORM agar repository-nya bisa di-inject
  imports: [TypeOrmModule.forFeature([Category])],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  // Ekspor TypeOrmModule agar modul lain dapat menggunakan repository Category
  exports: [TypeOrmModule],
})
export class CategoriesModule {}
