import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { Order } from "../../orders/entities/order.entity.js";
import type { Relation } from "typeorm";
import { ShipmentStatus } from "../../config/enum.js";

/**
 * Entitas TypeORM yang merepresentasikan tabel `shipments` di database.
 * Menyimpan informasi kurir, nomor resi, dan status pengiriman untuk suatu pesanan (1-to-1).
 */
@Entity({name:'shipments'})
export class Shipment {
  /** Primary key unik berbentuk UUID untuk setiap data pengiriman. */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * Foreign key yang merujuk ke `orders.id` dengan constraint `UNIQUE`.
   * Artinya satu pesanan maksimal memiliki satu catatan pengiriman (rancangan sederhana).
   */
  @Column({ name: 'order_id', type: 'uuid', unique: true })
  orderId: string;

  /** Nama jasa ekspedisi / kurir (misal: `JNE`, `J&T`, `SiCepat`). */
  @Column({ type: 'varchar', length: 100 })
  courier: string;

  /** Nomor resi pelacakan paket dari kurir (`null` jika paket belum diserahkan ke kurir). */
  @Column({
    name: 'tracking_number',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  trackingNumber: string | null;

  /** Status pengiriman saat ini sesuai enum `ShipmentStatus` (default: `PENDING`). */
  @Column({ type: 'varchar', length: 30, default: ShipmentStatus.PENDING })
  status: ShipmentStatus;

  /** Waktu saat paket mulai dikirim oleh kurir (`null` jika belum dikirim). */
  @Column({ name: 'shipped_at', type: 'timestamp', nullable: true })
  shippedAt: Date | null;

  /** Waktu saat paket diterima oleh pelanggan (`null` jika belum sampai). */
  @Column({ name: 'delivered_at', type: 'timestamp', nullable: true })
  deliveredAt: Date | null;

  /**
   * Relasi One-to-One: satu data pengiriman (1) terhubung ke satu pesanan (1).
   * `onDelete: 'CASCADE'` artinya jika order dihapus, data pengirimannya ikut terhapus.
   */
  @OneToOne(() => Order, (order) => order.shipment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Relation<Order>;

}