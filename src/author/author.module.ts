import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthorController } from './author.controller.js';
import { AuthorService } from './author.service.js';
import { Author } from './entities/author.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan pengarang buku (Author).
 * Menghubungkan entity Author dengan controller dan service-nya.
 */
@Module({
  // Daftarkan entity Author ke TypeORM agar repository-nya bisa di-inject
  imports: [TypeOrmModule.forFeature([Author])],
  controllers: [AuthorController],
  providers: [AuthorService],
  // Ekspor TypeOrmModule agar modul lain dapat menggunakan repository Author
  exports: [TypeOrmModule],
})
export class AuthorModule {}
