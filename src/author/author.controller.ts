import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { AuthorService } from './author.service.js';
import { CreateAuthorDto } from './dto/createAuthor.dto.js';

/**
 * Controller untuk menangani HTTP request pada endpoint `/author`.
 * Menyediakan operasi CRUD untuk data pengarang buku:
 * - GET (katalog publik): dapat diakses tanpa login (`@Public()`).
 * - POST / PUT / DELETE: wajib JWT + permission (`author.create`, `author.edit`, `author.delete`).
 */
@Controller('author')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuthorController {
    constructor(
        private readonly authorService: AuthorService
    ) {}

    /**
     * GET /author
     * Mengambil seluruh daftar pengarang buku.
     */
    @Public()
    @Get()
    findAll() {
        return this.authorService.findAll();
    }

    /**
     * GET /author/:id
     * Mengambil detail satu pengarang berdasarkan parameter ID.
     */
    @Public()
    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.authorService.findById(id);
    }

    /**
     * POST /author
     * Menambahkan data pengarang baru berdasarkan payload request body.
     */
    @Post()
    @RequirePermissions('author.create')
    create(@Body() author: CreateAuthorDto) {
        return this.authorService.create(author);
    }

    /**
     * PUT /author/:id
     * Memperbarui data pengarang berdasarkan ID dan data baru di request body.
     */
    @Put(':id')
    @RequirePermissions('author.edit')
    update(@Param('id') id: string, @Body() updateAuthor: CreateAuthorDto) {
        return this.authorService.update(id, updateAuthor);
    }

    /**
     * DELETE /author/:id
     * Menghapus data pengarang berdasarkan ID (soft-delete).
     */
    @Delete(':id')
    @RequirePermissions('author.delete')
    remove(@Param('id') id: string) {
        return this.authorService.remove(id);
    }
}
