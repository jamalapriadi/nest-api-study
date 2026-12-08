import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Book } from "../../books/entities/books.entity.js";


/**
 * Entity yang merepresentasikan tabel `categories` di database.
 * Menyimpan daftar kategori buku yang dapat dikaitkan ke banyak buku.
 */
@Entity({name:'categories'})
export class Category{
    /** Primary key bertipe UUID yang dibuat otomatis */
    @PrimaryGeneratedColumn('uuid')
    id: string;

    /** Nama kategori buku yang bersifat unik (maksimal 100 karakter) */
    @Column({ type: 'varchar', length: 100, unique: true })
    name: string;

    /** Relasi One-to-Many: satu kategori dapat memiliki banyak buku */
    @OneToMany(() => Book, (book) => book.category)
    books: Book[];

    /** Waktu saat data kategori pertama kali dibuat */
    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    /** Waktu terakhir kali data kategori diperbarui */
    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}