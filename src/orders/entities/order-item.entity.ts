import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Order } from "./order.entity.js";
import { Book } from "../../books/entities/books.entity.js";
import {decimalTransformer} from "../../config/decimal.transformers.js";

/**
 * Entitas TypeORM yang merepresentasikan tabel `order_items` (detail item pesanan).
 * Menjadi tabel penghubung antara `orders` dan `books` sekaligus menyimpan
 * jumlah pembelian dan snapshot harga satuan pada saat transaksi berlangsung.
 */
@Entity({name:'order_items'})
export class OrderItem {
  /** Primary key unik berbentuk UUID untuk setiap baris item pesanan. */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Foreign key yang merujuk ke kolom `id` pada tabel `orders`. */
  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  /** Foreign key yang merujuk ke kolom `id` pada tabel `books`. */
  @Column({ name: 'book_id', type: 'uuid' })
  bookId: string;

  /** Jumlah eksemplar buku yang dipesan pada baris item ini. */
  @Column({ type: 'int' })
  quantity: number;

  /**
   * Snapshot harga satuan buku saat transaksi dibuat.
   * Disimpan terpisah agar histori transaksi tetap akurat meski harga di tabel `books` berubah.
   */
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number;

  /** Total harga untuk baris item ini (`price * quantity`). */
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number;

  /**
   * Relasi Many-to-One: banyak item (N) termasuk dalam satu pesanan (1).
   * `onDelete: 'CASCADE'` artinya jika order dihapus, seluruh itemnya ikut terhapus.
   */
  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Relation<Order>;

  /**
   * Relasi Many-to-One: banyak item pesanan (N) merujuk pada satu buku (1).
   * `onDelete: 'RESTRICT'` mencegah buku dihapus jika pernah masuk dalam riwayat transaksi.
   */
  @ManyToOne(() => Book, (book) => book.orderItems, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'book_id' })
  book: Relation<Book>;

  /** Waktu saat baris item dibuat (otomatis diisi TypeORM). */
  @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
  
  /** Waktu terakhir kali baris item diperbarui (otomatis diperbarui TypeORM). */
  @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

}