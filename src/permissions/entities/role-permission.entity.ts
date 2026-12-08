import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Role } from '../../roles/entities/role.entity.js';
import { Permission } from './permission.entity.js';

/**
 * Entity tabel pivot (perantara) `role_permissions` untuk relasi Many-to-Many
 * antara tabel `roles` dan `permissions` menggunakan composite primary key.
 */
@Entity({ name: 'role_permissions' })
export class RolePermission {
  /** Bagian pertama composite primary key sekaligus foreign key ke tabel `roles` */
  @PrimaryColumn({ name: 'role_id', type: 'uuid' })
  roleId: string;

  /** Bagian kedua composite primary key sekaligus foreign key ke tabel `permissions` */
  @PrimaryColumn({ name: 'permission_id', type: 'uuid' })
  permissionId: string;

  /** Relasi Many-to-One ke Role; jika role dihapus, relasi ini ikut terhapus (CASCADE) */
  @ManyToOne(() => Role, (role) => role.permissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;

  /** Relasi Many-to-One ke Permission; jika permission dihapus, relasi ini ikut terhapus (CASCADE) */
  @ManyToOne(() => Permission, (permission) => permission.roles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'permission_id' })
  permission: Relation<Permission>;
}