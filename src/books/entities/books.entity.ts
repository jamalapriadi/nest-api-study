import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Category } from "../../categories/entities/categories.entity.js";
import type { Relation } from "typeorm";
import { Publisher } from "../../publishers/entities/publishers.entity.js";
import { BookAuthor } from "./book-author.entity.js";
import { OrderItem } from "../../orders/entities/order-item.entity.js";
import { decimalTransformer } from "../../config/decimal.transformers.js";
import { User } from "../../users/entities/user.entity.js";

/**
 * Entity yang merepresentasikan tabel `books` di database.
 * Menyimpan informasi utama buku serta relasinya ke kategori, penerbit, penulis, pemilik, dan item pesanan.
 */
@Entity({name:'books'})
export class Book{
    /** Primary key bertipe UUID yang dibuat otomatis */
    @PrimaryGeneratedColumn('uuid')
    id: string;

    /** Judul buku (maksimal 100 karakter) */
    @Column({type: 'varchar', length: 100})
    title: string;

    /** Nomor standar internasional buku (ISBN) */
    @Column({type: 'varchar', length: 50})
    isbn: string;

    /** Tahun terbit buku */
    @Column({type: 'int', default:0})
    publishedYear: number;

    /** Status ketersediaan buku untuk dijual atau dipinjam */
    @Column({type:'boolean', default: true})
    isAvailable: boolean;

    /** Harga buku bertipe decimal; decimalTransformer mengonversi string DB menjadi number di JS */
    @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
    price: number;

    /** Jumlah stok buku yang tersedia */
    @Column({ type: 'int', default: 0 })
    stock: number;

    /** Foreign key ke tabel `categories` (wajib diisi) */
    @Column({ name: 'category_id', type: 'uuid' })
    categoryId: string;

    /** Foreign key ke tabel `publishers` (opsional/boleh null) */
    @Column({ name: 'publisher_id', type: 'uuid', nullable: true })
    publisherId: string | null;

    /** Foreign key ke tabel `users` sebagai pemilik/pembuat data buku (opsional/boleh null) */
    @Column({ name: 'author_id', type: 'uuid', nullable: true })
    authorId: string | null;

    /** Relasi Many-to-One ke User pemilik data; jika user dihapus, kolom `author_id` diset null */
    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'author_id' })
    owner: Relation<User> | null;

    // Relasi Many-to-One: banyak buku (N) -> satu kategori (1); RESTRICT mencegah kategori dihapus jika masih dipakai buku
    @ManyToOne(() => Category, (category) => category.books, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'category_id' })
    category: Relation<Category>;

    // Relasi Many-to-One: banyak buku (N) -> satu penerbit (1); jika penerbit dihapus, publisher_id menjadi null
    @ManyToOne(() => Publisher, (publisher) => publisher.books, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'publisher_id' })
    publisher: Relation<Publisher> | null;

    // Relasi Many-to-Many antara buku (N) <-> penulis (N) melalui tabel pivot `book_authors`
    @OneToMany(() => BookAuthor, (bookAuthor) => bookAuthor.book, { cascade: ['insert'] })
    bookAuthors: BookAuthor[];

    // Relasi One-to-Many: satu buku (1) -> banyak item pesanan (N) di tabel `order_items`
    @OneToMany(() => OrderItem, (item) => item.book)
    orderItems: OrderItem[];

    /** Waktu saat data buku pertama kali dibuat */
    @CreateDateColumn({name: 'created_at'})
    createdAt: Date;

    /** Waktu terakhir kali data buku diperbarui */
    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date;

    /** Waktu soft-delete buku (null jika belum dihapus) */
    @DeleteDateColumn({name: 'deleted_at', default: null})
    deletedAt: Date;
}