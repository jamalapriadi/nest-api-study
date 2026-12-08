import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthorController } from './author.controller.js';
import { AuthorService } from './author.service.js';
import { Author } from './entities/author.entity.js';
import { CommonModule } from '../common/common.module.js';
import { UsersModule } from '../users/users.module.js';

/**
 * Modul NestJS untuk fitur pengelolaan pengarang buku (Author).
 * Menghubungkan entity Author dengan controller dan service-nya.
 */
@Module({
  // Daftarkan entity Author ke TypeORM agar repository-nya bisa di-inject
  imports: [TypeOrmModule.forFeature([Author]), CommonModule, UsersModule],
  controllers: [AuthorController],
  providers: [AuthorService],
  // Ekspor TypeOrmModule agar modul lain dapat menggunakan repository Author
  exports: [TypeOrmModule],
})
export class AuthorModule {}
