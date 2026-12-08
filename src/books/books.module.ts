import { Module } from '@nestjs/common';
import { BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from './entities/books.entity.js';
import { BookAuthor } from './entities/book-author.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan buku (Books).
 * Mendaftarkan entity Book dan tabel pivot BookAuthor beserta controller dan service-nya.
 */
@Module({
  // Daftarkan repository TypeORM untuk entity Book dan BookAuthor
  imports: [TypeOrmModule.forFeature([Book, BookAuthor])],
  controllers: [BooksController],
  providers: [BooksService],
  // Ekspor BooksService dan TypeOrmModule agar modul lain (misal Orders) dapat mengakses data buku
  exports: [BooksService, TypeOrmModule],
})
export class BooksModule {}
