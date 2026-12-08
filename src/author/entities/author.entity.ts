import { Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Book } from "../../books/entities/books.entity.js";

/**
 * Entity yang merepresentasikan tabel `authors` di database.
 * Menyimpan profil pengarang buku beserta relasi ke daftar bukunya.
 */
@Entity({name:'authors'})

export class Author{
    /** Primary key bertipe UUID yang dibuat otomatis */
    @PrimaryGeneratedColumn('uuid')
    id: string;

    /** Nama lengkap pengarang (maksimal 65 karakter) */
    @Column({type:'varchar', length: 65})
    nama_pengarang: string;

    /** Nama file atau URL foto profil pengarang */
    @Column({type:'varchar', length: 65})
    foto: string;

    /** Alamat domisili pengarang */
    @Column({type:'varchar'})
    alamat: string;

    /** Relasi One-to-Many ke entitas Book dengan opsi cascade aktif */
    @OneToMany(() => Book, (item) => item.id, {
        cascade:true
    })
    books: Book[];

    /** Waktu saat data pengarang pertama kali dibuat */
    @CreateDateColumn({name:'created_at'})
    createdAt: Date;

    /** Waktu terakhir kali data pengarang diperbarui */
    @UpdateDateColumn({name:'updated_at'})
    updatedAt: Date;

    /** Waktu soft-delete pengarang (null jika belum dihapus) */
    @DeleteDateColumn({name:'deleted_at', nullable:true})
    deletedAt: Date;
}