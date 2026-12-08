import * as argon2 from 'argon2';
import {
  ROLE_PERMISSION_MAP,
  SEED_PERMISSIONS,
  SEED_ROLES,
} from '../common/constants/rbac.constants.js';
import dataSource from '../config/data-source.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { User } from '../users/entities/user.entity.js';
import { ARGON2_OPTIONS } from '../users/users.service.js';

/**
 * Script Seed RBAC (Idempotent) — dijalankan melalui perintah `npm run seed`.
 * Mengisi data awal agar sistem autentikasi, RBAC, dan ABAC langsung bisa diuji:
 * 1. Daftar permissions (format `<module>.<action>` dan `<module>.<action>.own`) untuk seluruh modul
 * 2. Daftar roles (`admin`, `editor`, `staff`, `user`)
 * 3. Pemetaan `role_permissions` untuk masing-masing role
 * 4. Akun demo untuk masing-masing role (`admin`, `editor`, `staff`, `user`) beserta relasi `user_roles`
 *
 * Bersifat idempotent: aman dijalankan berulang kali tanpa membuat data duplikat.
 */

interface DemoAccount {
  nama: string;
  email: string;
  password: string;
  roleName: string;
  phone: string;
  alamat: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    nama: 'Administrator',
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@mail.com',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'admin123456',
    roleName: 'admin',
    phone: '080000000001',
    alamat: 'Kantor Pusat',
  },
  {
    nama: 'Editor Katalog',
    email: 'editor@mail.com',
    password: 'editor123456',
    roleName: 'editor',
    phone: '080000000002',
    alamat: 'Divisi Redaksi & Katalog',
  },
  {
    nama: 'Staff Operasional',
    email: 'staff@mail.com',
    password: 'staff123456',
    roleName: 'staff',
    phone: '080000000003',
    alamat: 'Divisi Operasional & Gudang',
  },
  {
    nama: 'User Pelanggan',
    email: 'user@mail.com',
    password: 'user123456',
    roleName: 'user',
    phone: '080000000004',
    alamat: 'Jl. Merdeka No. 1, Tegal',
  },
];

async function seed() {
  // Buka koneksi database menggunakan konfigurasi TypeORM DataSource
  await dataSource.initialize();

  try {
    // Jalankan seluruh proses seed dalam satu transaksi agar atomik (sukses semua atau rollback semua)
    await dataSource.transaction(async (manager) => {
      const permissionRepo = manager.getRepository(Permission);
      const roleRepo = manager.getRepository(Role);
      const rolePermissionRepo = manager.getRepository(RolePermission);
      const userRepo = manager.getRepository(User);
      const userRoleRepo = manager.getRepository(UserRole);

      // 1. Seed permissions secara idempotent berdasarkan kolom unik `name`
      const permissionMap = new Map<string, Permission>();

      for (const item of SEED_PERMISSIONS) {
        let permission = await permissionRepo.findOne({
          where: { name: item.name },
          withDeleted: true,
        });

        if (!permission) {
          permission = permissionRepo.create({
            name: item.name,
            description: item.description,
            isActive: true,
          });
          permission = await permissionRepo.save(permission);
        }

        permissionMap.set(item.name, permission);
      }

      // 2. Seed roles secara idempotent berdasarkan kolom unik `name`
      const roleMap = new Map<string, Role>();

      for (const item of SEED_ROLES) {
        let role = await roleRepo.findOne({
          where: { name: item.name },
          withDeleted: true,
        });

        if (!role) {
          role = roleRepo.create({
            name: item.name,
            description: item.description,
            isActive: true,
          });
          role = await roleRepo.save(role);
        }

        roleMap.set(item.name, role);
      }

      // 3. Hubungkan setiap role dengan daftar permission-nya pada tabel `role_permissions`
      for (const [roleName, permNames] of Object.entries(ROLE_PERMISSION_MAP)) {
        const role = roleMap.get(roleName);
        if (!role) continue;

        for (const permName of permNames) {
          const permission = permissionMap.get(permName);
          if (!permission) continue;

          const exists = await rolePermissionRepo.findOneBy({
            roleId: role.id,
            permissionId: permission.id,
          });

          if (!exists) {
            await rolePermissionRepo.save(
              rolePermissionRepo.create({
                roleId: role.id,
                permissionId: permission.id,
              }),
            );
          }
        }
      }

      // 4. Buat akun demo untuk setiap role (admin, editor, staff, user) secara idempotent
      for (const account of DEMO_ACCOUNTS) {
        let user = await userRepo.findOne({
          where: { email: account.email },
          withDeleted: true,
        });

        if (!user) {
          const passwordHash = await argon2.hash(
            account.password,
            ARGON2_OPTIONS,
          );
          user = await userRepo.save(
            userRepo.create({
              nama: account.nama,
              email: account.email,
              password: passwordHash,
              phone: account.phone,
              alamat: account.alamat,
              isActive: true,
            }),
          );
        }

        // Pastikan setiap akun demo memiliki relasi ke role-nya di tabel `user_roles`
        const role = roleMap.get(account.roleName);
        if (role) {
          const hasRole = await userRoleRepo.findOneBy({
            userId: user.id,
            roleId: role.id,
          });
          if (!hasRole) {
            await userRoleRepo.save(
              userRoleRepo.create({
                userId: user.id,
                roleId: role.id,
              }),
            );
          }
        }
      }
    });

    console.log('Seed RBAC & akun demo selesai.');
    console.log('Akun demo yang tersedia:');
    for (const account of DEMO_ACCOUNTS) {
      console.log(
        `  - [${account.roleName}] ${account.email} / ${account.password}`,
      );
    }
  } finally {
    // Selalu tutup koneksi database setelah script selesai
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error('Gagal menjalankan seed:', error);
  process.exit(1);
});
