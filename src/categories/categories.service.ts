import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/categories.entity.js';
import { CreateCategoryDto } from './dto/createCategory.dto.js';

/**
 * Service yang menangani logika bisnis dan akses database untuk entitas Category (kategori buku),
 * termasuk validasi agar tidak ada nama kategori yang duplikat.
 */
@Injectable()
export class CategoriesService {
    constructor(
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>
    ) {}

    /**
     * Mengambil seluruh data kategori, diurutkan dari yang terbaru.
     */
    async findAll(): Promise<Category[]> {
        return await this.categoryRepository.find({
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Mencari satu kategori berdasarkan ID.
     * Melempar NotFoundException jika kategori tidak ditemukan.
     */
    async findById(id: string): Promise<Category> {
        const category = await this.categoryRepository.findOneBy({ id });

        if (!category) {
            throw new NotFoundException(`Kategori ${id} tidak ditemukan`);
        }

        return category;
    }

    /**
     * Membuat kategori baru setelah memastikan nama kategori belum terdaftar.
     */
    async create(category: CreateCategoryDto): Promise<Category> {
        // Cek apakah nama kategori sudah ada untuk menghindari duplikasi
        const existingCategory = await this.categoryRepository.findOneBy({
            name: category.name
        });

        if (existingCategory) {
            throw new ConflictException(
                `Kategori ${category.name} sudah ada`
            );
        }

        // Buat instance entity Category dari DTO lalu simpan ke database
        const newCategory = this.categoryRepository.create(category);

        return await this.categoryRepository.save(newCategory);
    }

    /**
     * Memperbarui data kategori berdasarkan ID.
     * Jika nama diubah, dicek terlebih dahulu agar tidak bentrok dengan kategori lain.
     */
    async update(id: string, updateCategory: CreateCategoryDto): Promise<Category> {
        const category = await this.findById(id);

        // Validasi keunikan hanya ketika nama kategori benar-benar berubah
        if (updateCategory.name !== category.name) {
            const existingCategory = await this.categoryRepository.findOneBy({
                name: updateCategory.name
            });

            if (existingCategory) {
                throw new ConflictException(
                    `Kategori ${updateCategory.name} sudah ada`
                );
            }
        }

        // Gabungkan data baru ke entity yang ditemukan lalu simpan
        const updatedCategory = this.categoryRepository.merge(
            category,
            updateCategory
        );

        return await this.categoryRepository.save(updatedCategory);
    }

    /**
     * Menghapus data kategori secara permanen (hard-delete) berdasarkan ID.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Pastikan kategori ada sebelum dihapus
        await this.findById(id);

        await this.categoryRepository.delete(id);

        return {
            message: `Kategori ${id} berhasil dihapus`,
            deletedId: id
        };
    }
}
