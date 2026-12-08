import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { UserRole } from '../../roles/entities/user-role.entity.js';
import { RefreshToken } from '../../auth/entities/refresh-token.entity.js';

/**
 * Entity User merepresentasikan tabel `users` di database PostgreSQL.
 * Menyimpan data akun pengguna, password dalam bentuk hash (Argon2id),
 * serta relasi ke role (`user_roles`) dan refresh token (`refresh_tokens`).
 */
@Entity({ name: 'users' })
export class User {
  // Primary key bertipe UUID yang dibuat otomatis oleh PostgreSQL
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 65 })
  nama: string;

  // Kolom email bersifat unik agar tidak ada dua akun dengan email yang sama
  @Column({ type: 'varchar', length: 65, unique: true })
  email: string;

  // Hanya menyimpan password hash (Argon2id), bukan password asli.
  // `select: false` membuat kolom ini TIDAK ikut terambil pada query default,
  // sehingga mencegah kebocoran password hash ke response API.
  @Column({ type: 'varchar', select: false })
  password: string;

  @Column({ type: 'varchar', length: 65 })
  phone: string;

  @Column({ type: 'varchar' })
  alamat: string;

  @Column({ type: 'varchar', length: 65, nullable: true })
  foto: string;

  // Menandai apakah akun aktif; akun dengan isActive = false akan ditolak saat login & validasi JWT
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // Relasi 1-ke-banyak ke tabel penghubung `user_roles` (satu user bisa punya banyak role)
  @OneToMany(() => UserRole, (userRole) => userRole.user)
  roles: Relation<UserRole[]>;

  // Relasi 1-ke-banyak ke tabel `refresh_tokens` untuk mendukung rotasi & pencabutan sesi login
  @OneToMany(() => RefreshToken, (refreshToken) => refreshToken.user)
  refreshTokens: Relation<RefreshToken[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Mendukung soft delete (data tidak langsung terhapus permanen, hanya diisi timestamp)
  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date;
}
