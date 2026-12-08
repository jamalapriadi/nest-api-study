import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Author } from './entities/author.entity.js';
import { CreateAuthorDto } from './dto/createAuthor.dto.js';

/**
 * Service yang menangani logika bisnis dan akses database untuk entitas Author (pengarang).
 */
@Injectable()
export class AuthorService {
    constructor(
        @InjectRepository(Author)
        private readonly authorRepository: Repository<Author>
    ) {}

    /**
     * Mengambil seluruh data pengarang, diurutkan dari yang terbaru.
     */
    async findAll(): Promise<Author[]> {
        return await this.authorRepository.find({
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Mencari satu pengarang berdasarkan ID.
     * Melempar NotFoundException jika data tidak ditemukan.
     */
    async findById(id: string): Promise<Author> {
        const author = await this.authorRepository.findOneBy({ id });

        if (!author) {
            throw new NotFoundException(`Author ${id} tidak ditemukan`);
        }

        return author;
    }

    /**
     * Membuat dan menyimpan data pengarang baru ke database.
     */
    async create(author: CreateAuthorDto): Promise<Author> {
        // Konversi DTO menjadi instance entity Author sebelum disimpan
        const newAuthor = this.authorRepository.create(author);

        return await this.authorRepository.save(newAuthor);
    }

    /**
     * Memperbarui data pengarang berdasarkan ID.
     */
    async update(id: string, updateAuthor: CreateAuthorDto): Promise<Author> {
        // Pastikan pengarang ada terlebih dahulu
        const author = await this.findById(id);

        // Gabungkan data baru ke entity lama lalu simpan perubahannya
        const updatedAuthor = this.authorRepository.merge(author, updateAuthor);

        return await this.authorRepository.save(updatedAuthor);
    }

    /**
     * Menghapus data pengarang secara soft-delete berdasarkan ID.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Validasi keberadaan data sebelum melakukan soft-delete
        await this.findById(id);

        await this.authorRepository.softDelete(id);

        return {
            message: `Author ${id} berhasil dihapus`,
            deletedId: id
        };
    }
}
