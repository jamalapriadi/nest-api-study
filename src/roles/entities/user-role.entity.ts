import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Role } from './role.entity.js';

/**
 * Entity tabel pivot (perantara) `user_roles` untuk relasi Many-to-Many
 * antara tabel `users` dan `roles` menggunakan composite primary key.
 */
@Entity({ name: 'user_roles' })
export class UserRole {
  /** Bagian pertama composite primary key sekaligus foreign key ke tabel `users` */
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  /** Bagian kedua composite primary key sekaligus foreign key ke tabel `roles` */
  @PrimaryColumn({ name: 'role_id', type: 'uuid' })
  roleId: string;

  /** Relasi Many-to-One ke User; jika user dihapus, relasi ini ikut terhapus (CASCADE) */
  @ManyToOne(() => User, (user) => user.roles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  /** Relasi Many-to-One ke Role; jika role dihapus, relasi ini ikut terhapus (CASCADE) */
  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;
}