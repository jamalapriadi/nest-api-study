import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Order } from "../../orders/entities/order.entity.js";
import {decimalTransformer} from "../../config/decimal.transformers.js";
import { PaymentStatus } from "../../config/enum.js";


/**
 * Entitas TypeORM yang merepresentasikan tabel `payments` di database.
 * Menyimpan catatan pembayaran untuk suatu pesanan (relasi 1-to-1 dengan tabel `orders`).
 */
@Entity({name:'payments'})
export class Payment {
  /** Primary key unik berbentuk UUID untuk setiap transaksi pembayaran. */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * Foreign key yang merujuk ke `orders.id` dengan constraint `UNIQUE`.
   * Artinya satu pesanan hanya memiliki satu catatan pembayaran (rancangan sederhana).
   * Hapus `unique` dan ubah relasi menjadi ManyToOne jika ingin mendukung banyak percobaan bayar.
   */
  @Column({ name: 'order_id', type: 'uuid', unique: true })
  orderId: string;

  /** Metode pembayaran yang digunakan (misal: `transfer_bank`, `qris`, `ewallet`). */
  @Column({ name: 'payment_method', type: 'varchar', length: 50 })
  paymentMethod: string;

  /**
   * Nominal pembayaran dengan tipe `decimal(12, 2)`.
   * Menggunakan `decimalTransformer` agar nilai dari database otomatis bertipe `number`.
   */
  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  amount: number;

  /** Status pembayaran sesuai enum `PaymentStatus` (default: `PENDING`). */
  @Column({ type: 'varchar', length: 30, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  /** Waktu saat pembayaran dikonfirmasi lunas (`null` jika belum dibayar). */
  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date | null;

  /**
   * Relasi One-to-One: satu pembayaran (1) terhubung ke satu pesanan (1).
   * `onDelete: 'CASCADE'` artinya jika order dihapus, catatan pembayarannya ikut terhapus.
   */
  @OneToOne(() => Order, (order) => order.payment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Relation<Order>;

  /** Waktu saat catatan pembayaran pertama kali dibuat (otomatis diisi TypeORM). */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

}