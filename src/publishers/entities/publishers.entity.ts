import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Book } from "../../books/entities/books.entity.js";


/**
 * Entity yang merepresentasikan tabel `publishers` di database.
 * Menyimpan daftar penerbit buku yang dapat dikaitkan ke banyak buku.
 */
@Entity({name:'publishers'})
export class Publisher{
    /** Primary key bertipe UUID yang dibuat otomatis */
    @PrimaryGeneratedColumn('uuid')
    id: string;

    /** Nama penerbit buku (maksimal 150 karakter) */
    @Column({ type: 'varchar', length: 150 })
    name: string;

    /** Relasi One-to-Many: satu penerbit dapat menerbitkan banyak buku */
    @OneToMany(() => Book, (book) => book.publisher)
    books: Book[];

    /** Waktu saat data penerbit pertama kali dibuat */
    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    /** Waktu terakhir kali data penerbit diperbarui */
    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}