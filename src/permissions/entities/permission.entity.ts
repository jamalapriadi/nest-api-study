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
import { RolePermission } from './role-permission.entity.js';

/**
 * Entity yang merepresentasikan tabel `permissions` di database.
 * Menyimpan daftar izin/hak akses spesifik yang dapat diberikan ke suatu role.
 */
@Entity({ name: 'permissions' })
export class Permission {
  /** Primary key bertipe UUID yang dibuat otomatis oleh database */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Nama unik permission (contoh: `books:create`, `users:read`) */
  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  /** Penjelasan singkat mengenai kegunaan permission (opsional/boleh null) */
  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  /** Status apakah permission sedang aktif digunakan */
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  /** Relasi One-to-Many ke tabel pivot `role_permissions` (daftar role yang memiliki permission ini) */
  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.permission,
  )
  roles: Relation<RolePermission[]>;

  /** Waktu saat data pertama kali dibuat (diisi otomatis oleh TypeORM) */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /** Waktu terakhir kali data diperbarui (diperbarui otomatis oleh TypeORM) */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /** Waktu penghapusan data untuk fitur soft-delete (null jika belum dihapus) */
  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}
