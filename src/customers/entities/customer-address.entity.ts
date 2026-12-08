import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Customer } from "./customer.entity.js";
import type { Relation } from "typeorm";

/**
 * Entitas TypeORM yang merepresentasikan tabel `customer_addresses` di database.
 * Menyimpan detail alamat pengiriman yang dimiliki oleh seorang pelanggan.
 */
@Entity({name:'customer_addresses'})
export class CustomerAddress{
    /** Primary key unik berbentuk UUID untuk setiap alamat. */
    @PrimaryGeneratedColumn('uuid')
    id: string;

    /** Foreign key yang merujuk ke kolom `id` pada tabel `customers`. */
    @Column({ name: 'customer_id', type: 'uuid' })
    customerId: string;

    /** Nama penerima paket pada alamat ini (maksimal 150 karakter). */
    @Column({ name: 'recipient_name', type: 'varchar', length: 150 })
    recipientName: string;

    /** Nomor telepon penerima yang dapat dihubungi kurir (maksimal 20 karakter). */
    @Column({ type: 'varchar', length: 20 })
    phone: string;

    /** Alamat lengkap pengiriman (jalan, nomor rumah, RT/RW, kelurahan, dll.). */
    @Column({ type: 'text' })
    address: string;

    /** Nama kota atau kabupaten tujuan pengiriman (maksimal 100 karakter). */
    @Column({ type: 'varchar', length: 100 })
    city: string;

    /**
     * Relasi Many-to-One: banyak alamat (N) dimiliki oleh satu pelanggan (1).
     * `onDelete: 'CASCADE'` artinya jika pelanggan dihapus permanen, alamatnya ikut terhapus.
     */
    @ManyToOne(() => Customer, (customer) => customer.addresses, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'customer_id' })
    customer: Relation<Customer>;

    /** Kode pos wilayah tujuan (maksimal 10 karakter). */
    @Column({ name: 'postal_code', type: 'varchar', length: 10 })
    postalCode: string;

    /** Waktu saat data alamat dibuat (otomatis diisi TypeORM). */
    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
    
    /** Waktu terakhir kali data alamat diperbarui (otomatis diperbarui TypeORM). */
    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}