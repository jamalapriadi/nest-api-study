import { Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { CustomerAddress } from "./customer-address.entity.js";
import { Order } from "../../orders/entities/order.entity.js";


/**
 * Entitas TypeORM yang merepresentasikan tabel `customers` di database.
 * Menyimpan data profil pelanggan beserta relasinya ke alamat pengiriman dan pesanan.
 */
@Entity({name:'customers'})
export class Customer{
    /** Primary key unik berbentuk UUID yang dibuat otomatis oleh database. */
    @PrimaryGeneratedColumn('uuid')
        id: string;

    /** Nama lengkap pelanggan (maksimal 150 karakter). */
    @Column({type: 'varchar', length: 150})
        nama: string;

    /** Alamat email pelanggan (maksimal 150 karakter). */
    @Column({type: 'varchar', length: 150})
        email: string;
    
    /** Nomor telepon / WhatsApp pelanggan (maksimal 20 karakter). */
    @Column({type: 'varchar', length: 20})
        phone: string;

    /** Kata sandi akun pelanggan. */
    @Column({type: 'varchar'})
        password: string;

    /** Alamat singkat atau domisili utama pelanggan (maksimal 50 karakter). */
    @Column({type: 'varchar', length: 50})
        alamat: string;

    /** Relasi One-to-Many: satu pelanggan (1) dapat memiliki banyak alamat pengiriman (N). */
    @OneToMany(() => CustomerAddress, (address) => address.customer)
        addresses: CustomerAddress[];

    /** Relasi One-to-Many: satu pelanggan (1) dapat membuat banyak pesanan / orders (N). */
    @OneToMany(() => Order, (order) => order.customer)
        orders: Order[];

    /** Waktu saat data pelanggan pertama kali dibuat (otomatis diisi TypeORM). */
    @CreateDateColumn({name: 'created_at'})
        createdAt: Date;
    
    /** Waktu terakhir kali data pelanggan diperbarui (otomatis diperbarui TypeORM). */
    @UpdateDateColumn({name: 'updated_at'})
        updatedAt: Date;
    
    /** Waktu penghapusan lunak (soft delete); bernilai `null` jika data masih aktif. */
    @DeleteDateColumn({name: 'deleted_at', default: null})
        deletedAt: Date;
}