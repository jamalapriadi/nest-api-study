import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Book } from "./books.entity.js";
import { Author } from "../../author/entities/author.entity.js";
import type { Relation } from "typeorm";

/**
 * Entity tabel pivot (perantara) `book_authors` untuk relasi Many-to-Many
 * antara tabel `books` dan `authors` menggunakan composite primary key.
 */
@Entity({name:'book_authors'})
export class BookAuthor {
  /** Bagian pertama composite primary key sekaligus foreign key ke tabel `books` */
  @PrimaryColumn({ name: 'book_id', type: 'uuid' })
  bookId: string;

  /** Bagian kedua composite primary key sekaligus foreign key ke tabel `authors` */
  @PrimaryColumn({ name: 'author_id', type: 'uuid' })
  authorId: string;

  /** Relasi Many-to-One ke Book; jika buku dihapus, baris pivot ikut terhapus (CASCADE) */
  @ManyToOne(() => Book, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'book_id' })
  book: Relation<Book>;

  /** Relasi Many-to-One ke Author; jika pengarang dihapus, baris pivot ikut terhapus (CASCADE) */
  @ManyToOne(() => Author, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'author_id' })
  author: Relation<Author>;
}