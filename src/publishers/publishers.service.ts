import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Publisher } from './entities/publishers.entity.js';
import { CreatePublisherDto } from './dto/createPublisher.dto.js';

/**
 * Service yang menangani logika bisnis dan akses database untuk entitas Publisher (penerbit buku).
 */
@Injectable()
export class PublishersService {
    constructor(
        @InjectRepository(Publisher)
        private readonly publisherRepository: Repository<Publisher>
    ) {}

    /**
     * Mengambil seluruh data penerbit, diurutkan dari yang terbaru.
     */
    async findAll(): Promise<Publisher[]> {
        return await this.publisherRepository.find({
            order: { createdAt: 'DESC' }
        });
    }

    /**
     * Mencari satu penerbit berdasarkan ID.
     * Melempar NotFoundException jika data penerbit tidak ditemukan.
     */
    async findById(id: string): Promise<Publisher> {
        const publisher = await this.publisherRepository.findOneBy({ id });

        if (!publisher) {
            throw new NotFoundException(`Publisher ${id} tidak ditemukan`);
        }

        return publisher;
    }

    /**
     * Membuat dan menyimpan data penerbit baru ke database.
     */
    async create(publisher: CreatePublisherDto): Promise<Publisher> {
        // Konversi DTO menjadi instance entity Publisher lalu simpan
        const newPublisher = this.publisherRepository.create(publisher);

        return await this.publisherRepository.save(newPublisher);
    }

    /**
     * Memperbarui data penerbit berdasarkan ID.
     */
    async update(id: string, updatePublisher: CreatePublisherDto): Promise<Publisher> {
        // Pastikan penerbit ada sebelum diperbarui
        const publisher = await this.findById(id);

        // Gabungkan perubahan dari DTO ke entity yang ada lalu simpan
        const updatedPublisher = this.publisherRepository.merge(publisher, updatePublisher);

        return await this.publisherRepository.save(updatedPublisher);
    }

    /**
     * Menghapus data penerbit secara permanen (hard-delete) berdasarkan ID.
     */
    async remove(id: string): Promise<{ message: string; deletedId: string }> {
        // Pastikan data penerbit ada sebelum dihapus
        await this.findById(id);

        await this.publisherRepository.delete(id);

        return {
            message: `Publisher ${id} berhasil dihapus`,
            deletedId: id
        };
    }
}
