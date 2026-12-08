import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto } from './dto/createCategory.dto.js';

/**
 * Controller untuk menangani HTTP request pada endpoint `/categories`.
 * Menyediakan operasi CRUD untuk data kategori buku:
 * - GET (katalog publik): dapat diakses tanpa login (`@Public()`).
 * - POST / PUT / DELETE: wajib JWT + permission (`category.create`, `category.edit`, `category.delete`).
 */
@Controller('categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CategoriesController {
    constructor(
        private readonly categoriesService: CategoriesService
    ) {}

    /**
     * GET /categories
     * Mengambil seluruh daftar kategori buku.
     */
    @Public()
    @Get()
    findAll() {
        return this.categoriesService.findAll();
    }

    /**
     * GET /categories/:id
     * Mengambil detail satu kategori berdasarkan parameter ID.
     */
    @Public()
    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.categoriesService.findById(id);
    }

    /**
     * POST /categories
     * Menambahkan kategori buku baru berdasarkan data pada request body.
     */
    @Post()
    @RequirePermissions('category.create')
    create(@Body() category: CreateCategoryDto) {
        return this.categoriesService.create(category);
    }

    /**
     * PUT /categories/:id
     * Memperbarui data kategori berdasarkan ID dan payload request body.
     */
    @Put(':id')
    @RequirePermissions('category.edit')
    update(@Param('id') id: string, @Body() updateCategory: CreateCategoryDto) {
        return this.categoriesService.update(id, updateCategory);
    }

    /**
     * DELETE /categories/:id
     * Menghapus data kategori secara permanen berdasarkan ID.
     */
    @Delete(':id')
    @RequirePermissions('category.delete')
    remove(@Param('id') id: string) {
        return this.categoriesService.remove(id);
    }
}
