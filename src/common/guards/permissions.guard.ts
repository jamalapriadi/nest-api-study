import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../../auth/jwt.strategy.js';
import type { Permission } from '../../permissions/entities/permission.entity.js';
import { UsersService } from '../../users/users.service.js';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

/**
 * Memecah string `permission.name` dari database menjadi bagian terstruktur:
 * - Format 2 bagian: `"<module>.<action>"` -> contoh `"book.view"`, `"book.create"`, `"user.manage"`
 * - Format 3 bagian: `"<module>.<action>.<scope>"` -> contoh `"book.edit.own"`
 * Mengembalikan `null` jika format tidak sesuai.
 */
export function parsePermissionName(name: string): {
  subject: string;
  action: string;
  scope?: string;
} | null {
  const parts = name.split('.');
  if (parts.length < 2) {
    return null;
  }
  const [subject, action, scope] = parts;
  if (!subject || !action) {
    return null;
  }
  return { subject, action, scope };
}

/**
 * PermissionsGuard adalah guard RBAC (Role-Based Access Control) berbasis database.
 * Alur kerja pada setiap request:
 * 1. Melewati pemeriksaan jika endpoint ditandai `@Public()`.
 * 2. Membaca metadata `@RequirePermissions(...)` dari handler/controller (format `<module>.<action>`).
 * 3. Mengambil `request.user` yang sebelumnya diisi oleh JwtAuthGuard/JwtStrategy.
 * 4. Mengambil daftar role & permission aktif user langsung dari database PostgreSQL.
 * 5. Memastikan SEMUA permission yang diminta endpoint dimiliki oleh user
 *    (mendukung wildcard action `manage` / `*` dan wildcard subject `all` / `*`).
 * 6. Jika tidak terpenuhi, tolak request dengan HTTP 403 Forbidden.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 0. Jika endpoint ditandai @Public(), lewati pemeriksaan permission
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) {
      return true;
    }

    // 1. Ambil daftar permission yang disyaratkan pada method atau class controller
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Jika endpoint tidak memasang @RequirePermissions, izinkan lanjut
    if (!requiredPermissions?.length) {
      return true;
    }

    // 2. Ambil identitas user yang sudah terautentikasi dari request
    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const currentUser = request.user;

    if (!currentUser?.id) {
      throw new ForbiddenException('User tidak ditemukan');
    }

    // 3. Query role & permission aktif user dari database
    const user = await this.usersService.findUserPermissions(currentUser.id);

    // Kumpulkan semua objek Permission dari seluruh role yang dimiliki user (mendukung multi-role)
    const permissions: Permission[] =
      user?.roles?.flatMap(
        (userRole) =>
          userRole.role?.permissions
            ?.map((rp) => rp.permission)
            .filter((p): p is Permission => Boolean(p)) ?? [],
      ) ?? [];

    // Ubah setiap permission.name (misal 'book.view', 'book.edit.own') menjadi { subject, action, scope }
    const grantedPermissions = permissions
      .map((p) => parsePermissionName(p.name))
      .filter((parsed): parsed is NonNullable<typeof parsed> => parsed !== null);

    // 4. Periksa apakah semua permission yang dibutuhkan endpoint dimiliki oleh user
    const hasAllPermissions = requiredPermissions.every((requiredName) => {
      const required = parsePermissionName(requiredName);
      if (!required) {
        return false;
      }

      return grantedPermissions.some(
        (granted) =>
          (granted.subject === required.subject ||
            granted.subject === 'all' ||
            granted.subject === '*') &&
          (granted.action === required.action ||
            granted.action === 'manage' ||
            granted.action === '*'),
      );
    });

    // 5. Jika ada permission yang belum dimiliki, lempar 403 Forbidden
    if (!hasAllPermissions) {
      throw new ForbiddenException(
        'Anda tidak memiliki permission untuk melakukan aksi ini',
      );
    }

    return true;
  }
}
