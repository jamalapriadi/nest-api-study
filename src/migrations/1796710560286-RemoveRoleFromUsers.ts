import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration ini menghapus kolom `role` dari tabel `users`
 * karena relasi role user sudah dikelola melalui tabel pivot `user_roles`.
 */
export class RemoveRoleFromUsers1796710560286 implements MigrationInterface {
  name = 'RemoveRoleFromUsers1796710560286';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "role" character varying(20) NOT NULL DEFAULT 'user'`,
    );
  }
}
