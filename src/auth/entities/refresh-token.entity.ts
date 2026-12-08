import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

/**
 * Entity RefreshToken merepresentasikan tabel `refresh_tokens` di database.
 * Digunakan untuk menyimpan HASH dari refresh token (bukan token mentah),
 * sehingga server dapat memverifikasi, merotasi, dan mencabut (revoke) sesi login saat logout.
 */
@Entity({ name: 'refresh_tokens' })
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // ID pemilik refresh token (relasi ke tabel users)
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  // Hash SHA-256 dari refresh token; token asli tidak disimpan di database demi keamanan
  @Column({ name: 'token_hash', type: 'varchar', length: 255 })
  tokenHash: string;

  // Waktu kedaluwarsa refresh token
  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  // Diisi timestamp ketika token dicabut (saat logout atau setelah dirotasi)
  @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
  revokedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Jika user dihapus, semua refresh token miliknya ikut terhapus (CASCADE)
  @ManyToOne(() => User, (user) => user.refreshTokens, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;
}
