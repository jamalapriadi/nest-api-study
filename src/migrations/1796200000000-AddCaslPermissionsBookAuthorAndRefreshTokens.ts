import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration ini menambahkan dua perubahan skema database:
 * 1. Kolom `author_id` pada tabel `books` (FK ke `users.id`) untuk mendukung pemeriksaan kepemilikan ABAC (CASL).
 * 2. Tabel `refresh_tokens` (FK ke `users.id`) untuk menyimpan hash refresh token, rotasi, dan pencabutan sesi logout.
 */
export class AddCaslPermissionsBookAuthorAndRefreshTokens1796200000000 implements MigrationInterface {
  name = 'AddCaslPermissionsBookAuthorAndRefreshTokens1796200000000';

  // Dijalankan saat `npm run migration:run`
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Tambah kolom author_id pada books (nullable agar data buku lama tetap valid)
    await queryRunner.query(`ALTER TABLE "books" ADD "author_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "books" ADD CONSTRAINT "FK_books_author_id_users" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    // Buat tabel refresh_tokens untuk autentikasi jangka panjang yang aman
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "token_hash" character varying(255) NOT NULL, "expires_at" TIMESTAMP NOT NULL, "revoked_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_refresh_tokens_user_id_users" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  // Dijalankan saat `npm run migration:revert` (membatalkan perubahan `up` dengan urutan terbalik)
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_user_id_users"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);

    await queryRunner.query(
      `ALTER TABLE "books" DROP CONSTRAINT "FK_books_author_id_users"`,
    );
    await queryRunner.query(`ALTER TABLE "books" DROP COLUMN "author_id"`);
  }
}
