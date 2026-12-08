import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Customer } from "../../customers/entities/customer.entity.js";
import { OrderItem } from "./order-item.entity.js";
import { OrderStatus } from "../../config/enum.js";
import {decimalTransformer} from "../../config/decimal.transformers.js";
import { Payment } from "../../payments/entities/payment.entity.js";
import { Shipment } from "../../shipments/entities/shipment.entity.js";

/**
 * Entitas TypeORM yang merepresentasikan tabel `orders` (header pesanan) di database.
 * Menyimpan informasi umum pesanan, snapshot alamat pengiriman saat checkout,
 * serta relasi ke pelanggan, item buku, pembayaran, dan pengiriman.
 */
@Entity({name:'orders'})
export class Order {
  /** Primary key unik berbentuk UUID untuk setiap pesanan. */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Foreign key yang merujuk ke kolom `id` pada tabel `customers`. */
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  /** Nomor pesanan unik yang mudah dibaca manusia (misal: `ORD-2026-0001`). */
  @Column({ name: 'order_number', type: 'varchar', length: 50, unique: true })
  orderNumber: string;

  /** Status terkini pesanan sesuai enum `OrderStatus` (default: `PENDING`). */
  @Column({ type: 'varchar', length: 30, default: OrderStatus.PENDING })
  status: OrderStatus;

  /**
   * Total harga seluruh item dalam pesanan.
   * Menggunakan `decimal(12, 2)` dengan `decimalTransformer` agar dikonversi otomatis ke `number`.
   */
  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  totalAmount: number;

  // ---- Snapshot alamat pengiriman saat checkout ----
  // Disimpan langsung di tabel orders agar histori alamat pengiriman tidak berubah
  // meskipun pelanggan mengubah data alamatnya di tabel customer_addresses di kemudian hari.

  /** Nama penerima paket pada saat checkout. */
  @Column({ name: 'shipping_recipient_name', type: 'varchar', length: 150 })
  shippingRecipientName: string;

  /** Nomor telepon penerima paket pada saat checkout. */
  @Column({ name: 'shipping_phone', type: 'varchar', length: 20 })
  shippingPhone: string;

  /** Alamat lengkap pengiriman pada saat checkout. */
  @Column({ name: 'shipping_address', type: 'text' })
  shippingAddress: string;

  /** Kota tujuan pengiriman pada saat checkout. */
  @Column({ name: 'shipping_city', type: 'varchar', length: 100 })
  shippingCity: string;

  /** Kode pos tujuan pengiriman pada saat checkout. */
  @Column({ name: 'shipping_postal_code', type: 'varchar', length: 10 })
  shippingPostalCode: string;

  /**
   * Relasi Many-to-One: banyak pesanan (N) dimiliki oleh satu pelanggan (1).
   * `onDelete: 'RESTRICT'` mencegah penghapusan permanen pelanggan jika masih punya pesanan.
   */
  @ManyToOne(() => Customer, (user) => user.orders, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'customer_id' })
  customer: Relation<Customer>;

  /** Relasi One-to-Many: satu pesanan (1) berisi banyak detail item buku (N). */
  @OneToMany(() => OrderItem, (item) => item.order)
  items: OrderItem[];

  /** Relasi One-to-One: satu pesanan (1) terhubung dengan satu catatan pembayaran (1). */
  @OneToOne(() => Payment, (payment) => payment.order)
  payment: Relation<Payment>;

  /** Relasi One-to-One: satu pesanan (1) terhubung dengan satu catatan pengiriman (1). */
  @OneToOne(() => Shipment, (shipment) => shipment.order)
  shipment: Relation<Shipment>;

  /** Waktu saat pesanan dibuat (otomatis diisi TypeORM). */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /** Waktu terakhir kali data pesanan diperbarui (otomatis diperbarui TypeORM). */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

}