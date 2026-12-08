import {
  AbilityBuilder,
  createMongoAbility,
  type MongoAbility,
  type Subject,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { parsePermissionName } from '../common/guards/permissions.guard.js';
import type { Permission } from '../permissions/entities/permission.entity.js';
import { UsersService } from '../users/users.service.js';

// Tipe Ability CASL yang mendukung pemeriksaan string subject maupun objek bertipe `subject('Book', book)`
export type AppAbility = MongoAbility<[string, Subject]>;

/**
 * CaslAbilityFactory membangun daftar kemampuan (Ability) CASL untuk seorang user
 * berdasarkan permission yang tersimpan di database.
 *
 * Digunakan untuk ABAC (Attribute-Based Access Control), misalnya:
 * - Permission `"book.edit"` -> boleh mengedit semua buku.
 * - Permission `"book.edit.own"` -> hanya boleh mengedit buku dengan `authorId === userId`.
 */
@Injectable()
export class CaslAbilityFactory {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Membuat instance AppAbility untuk user tertentu berdasarkan data permission terbaru di database.
   */
  async createForUser(userId: string): Promise<AppAbility> {
    const user = await this.usersService.findUserPermissions(userId);

    // AbilityBuilder dari CASL dipakai untuk menyusun aturan `can(...)`
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    // Gabungkan semua permission dari seluruh role aktif milik user
    const permissions: Permission[] =
      user?.roles?.flatMap(
        (userRole) =>
          userRole.role?.permissions
            ?.map((rolePermission) => rolePermission.permission)
            .filter((p): p is Permission => Boolean(p)) ?? [],
      ) ?? [];

    // Daftarkan setiap permission ke builder CASL
    for (const permission of permissions) {
      const parsed = parsePermissionName(permission.name);
      if (!parsed) {
        continue;
      }

      if (parsed.scope === 'own') {
        // Aturan ABAC: aksi hanya diizinkan jika atribut `authorId` pada objek sama dengan ID user login
        can(parsed.action, parsed.subject, { authorId: userId });
      } else {
        // Aturan RBAC umum: aksi diizinkan tanpa batasan kepemilikan
        can(parsed.action, parsed.subject);
      }
    }

    return build();
  }
}
