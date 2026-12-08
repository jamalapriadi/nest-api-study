import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { PublishersService } from './publishers.service.js';
import { CreatePublisherDto } from './dto/createPublisher.dto.js';

/**
 * Controller untuk menangani HTTP request pada endpoint `/publishers`.
 * Menyediakan operasi CRUD untuk data penerbit buku:
 * - GET (katalog publik): dapat diakses tanpa login (`@Public()`).
 * - POST / PUT / DELETE: wajib JWT + permission (`publisher.create`, `publisher.edit`, `publisher.delete`).
 */
@Controller('publishers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PublishersController {
    constructor(
        private readonly publishersService: PublishersService
    ) {}

    /**
     * GET /publishers
     * Mengambil seluruh daftar penerbit buku.
     */
    @Public()
    @Get()
    findAll() {
        return this.publishersService.findAll();
    }

    /**
     * GET /publishers/:id
     * Mengambil detail satu penerbit berdasarkan parameter ID.
     */
    @Public()
    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.publishersService.findById(id);
    }

    /**
     * POST /publishers
     * Menambahkan data penerbit baru berdasarkan payload request body.
     */
    @Post()
    @RequirePermissions('publisher.create')
    create(@Body() publisher: CreatePublisherDto) {
        return this.publishersService.create(publisher);
    }

    /**
     * PUT /publishers/:id
     * Memperbarui data penerbit berdasarkan ID dan data baru pada request body.
     */
    @Put(':id')
    @RequirePermissions('publisher.edit')
    update(@Param('id') id: string, @Body() updatePublisher: CreatePublisherDto) {
        return this.publishersService.update(id, updatePublisher);
    }

    /**
     * DELETE /publishers/:id
     * Menghapus data penerbit secara permanen berdasarkan ID.
     */
    @Delete(':id')
    @RequirePermissions('publisher.delete')
    remove(@Param('id') id: string) {
        return this.publishersService.remove(id);
    }
}
