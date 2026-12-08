import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/jwt.strategy.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { BooksService } from './books.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

/**
 * BooksController mengelola endpoint CRUD buku (`/books`).
 * Seluruh endpoint dilindungi dua lapis guard:
 * 1. JwtAuthGuard -> memverifikasi identitas user dari JWT.
 * 2. PermissionsGuard -> memverifikasi permission RBAC dari database sesuai `@RequirePermissions`.
 * Khusus operasi update & delete, pemeriksaan kepemilikan (ABAC) dilakukan di dalam BooksService.
 */
@Controller('books')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  // GET /books -> Publik: katalog buku dapat dilihat tanpa login/role
  @Public()
  @Get()
  findAll() {
    return this.booksService.findAll();
  }

  // GET /books/:id -> Publik: detail buku dapat dilihat tanpa login/role
  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.booksService.findById(id);
  }

  // POST /books -> Membuat buku baru (wajib `book.create`).
  // `req.user.id` dikirim ke service agar `authorId` ditentukan oleh server, bukan dari input client.
  @Post()
  @RequirePermissions('book.create')
  create(
    @Body() book: CreateBookDto,
    @Request() req?: { user?: AuthenticatedUser },
  ) {
    return this.booksService.create(book, req?.user?.id);
  }

  // PUT /books/:id -> Memperbarui seluruh data buku (RBAC: `book.edit`, ABAC: cek kepemilikan di service)
  @Put(':id')
  @RequirePermissions('book.edit')
  update(
    @Param('id') id: string,
    @Body() updateBook: CreateBookDto,
    @Request() req?: { user?: AuthenticatedUser },
  ) {
    return this.booksService.update(id, updateBook, req?.user?.id);
  }

  // PATCH /books/:id -> Memperbarui sebagian data buku (RBAC: `book.edit`, ABAC: cek kepemilikan di service)
  @Patch(':id')
  @RequirePermissions('book.edit')
  patch(
    @Param('id') id: string,
    @Body() updateBook: UpdateBookDto,
    @Request() req?: { user?: AuthenticatedUser },
  ) {
    return this.booksService.update(id, updateBook, req?.user?.id);
  }

  // DELETE /books/:id -> Menghapus buku secara soft delete (RBAC: `book.delete`, ABAC: cek di service)
  @Delete(':id')
  @RequirePermissions('book.delete')
  remove(
    @Param('id') id: string,
    @Request() req?: { user?: AuthenticatedUser },
  ) {
    return this.booksService.remove(id, req?.user?.id);
  }
}
