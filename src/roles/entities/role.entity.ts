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
import { UserRole } from './user-role.entity.js';
import { RolePermission } from '../../permissions/entities/role-permission.entity.js';

/**
 * Entity yang merepresentasikan tabel `roles` di database.
 * Menyimpan daftar peran (role) yang mengelompokkan sekumpulan permission untuk user.
 */
@Entity({ name: 'roles' })
export class Role {
  /** Primary key bertipe UUID yang dibuat otomatis */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Nama unik role (contoh: `admin`, `librarian`, `member`) */
  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  /** Deskripsi singkat mengenai peran ini (opsional/boleh null) */
  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  /** Menandakan apakah role sedang aktif */
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  /** Relasi One-to-Many ke tabel pivot `user_roles` (daftar user yang memiliki role ini) */
  @OneToMany(() => UserRole, (userRole) => userRole.role)
  users: Relation<UserRole[]>;

  /** Relasi One-to-Many ke tabel pivot `role_permissions` (daftar permission milik role ini) */
  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.role,
  )
  permissions: Relation<RolePermission[]>;

  /** Waktu saat data pertama kali dibuat */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /** Waktu terakhir kali data diperbarui */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /** Waktu soft-delete (null jika data masih aktif) */
  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}