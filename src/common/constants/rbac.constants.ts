/**
 * Definisi terpusat untuk Role, Permission, dan pemetaan Role -> Permission.
 * Digunakan oleh script seed (`src/database/seed.ts`) dan menjadi sumber kebenaran
 * (single source of truth) untuk konfigurasi RBAC/ABAC pada aplikasi ini.
 *
 * Format nama permission:
 * - `<module>.<action>`       -> izin umum pada modul tertentu (RBAC), contoh: `book.view`, `book.create`, `book.edit`, `book.delete`
 * - `<module>.<action>.own`   -> izin terbatas pada record milik sendiri (ABAC via CASL), contoh: `book.edit.own`
 */

export interface SeedPermissionDefinition {
  name: string;
  description: string;
}

export interface SeedRoleDefinition {
  name: string;
  description: string;
}

export const DEFAULT_USER_ROLE = 'user';

export const SEED_PERMISSIONS: SeedPermissionDefinition[] = [
  // Katalog Buku (book)
  { name: 'book.view', description: 'Melihat daftar dan detail buku' },
  { name: 'book.create', description: 'Membuat data buku baru' },
  { name: 'book.edit', description: 'Memperbarui semua data buku' },
  {
    name: 'book.edit.own',
    description: 'Memperbarui buku milik sendiri (ABAC)',
  },
  { name: 'book.delete', description: 'Menghapus data buku' },

  // Pengarang (author)
  { name: 'author.view', description: 'Melihat daftar dan detail pengarang' },
  { name: 'author.create', description: 'Membuat data pengarang baru' },
  { name: 'author.edit', description: 'Memperbarui data pengarang' },
  { name: 'author.delete', description: 'Menghapus data pengarang' },

  // Kategori (category)
  { name: 'category.view', description: 'Melihat daftar dan detail kategori' },
  { name: 'category.create', description: 'Membuat kategori buku baru' },
  { name: 'category.edit', description: 'Memperbarui data kategori' },
  { name: 'category.delete', description: 'Menghapus data kategori' },

  // Penerbit (publisher)
  { name: 'publisher.view', description: 'Melihat daftar dan detail penerbit' },
  { name: 'publisher.create', description: 'Membuat data penerbit baru' },
  { name: 'publisher.edit', description: 'Memperbarui data penerbit' },
  { name: 'publisher.delete', description: 'Menghapus data penerbit' },

  // Pelanggan (customer)
  { name: 'customer.view', description: 'Melihat daftar dan detail pelanggan' },
  { name: 'customer.create', description: 'Membuat data pelanggan baru' },
  { name: 'customer.edit', description: 'Memperbarui data pelanggan' },
  { name: 'customer.delete', description: 'Menghapus data pelanggan' },

  // Alamat Pelanggan (customer_address)
  {
    name: 'customer_address.view',
    description: 'Melihat daftar dan detail alamat pengiriman pelanggan',
  },
  {
    name: 'customer_address.create',
    description: 'Menambahkan alamat pengiriman pelanggan',
  },
  {
    name: 'customer_address.edit',
    description: 'Memperbarui alamat pengiriman pelanggan',
  },
  {
    name: 'customer_address.delete',
    description: 'Menghapus alamat pengiriman pelanggan',
  },

  // Pesanan (order)
  { name: 'order.view', description: 'Melihat daftar dan detail pesanan' },
  { name: 'order.create', description: 'Membuat pesanan baru' },
  { name: 'order.edit', description: 'Memperbarui data dan item pesanan' },
  { name: 'order.delete', description: 'Menghapus/membatalkan pesanan' },

  // Pembayaran (payment)
  { name: 'payment.view', description: 'Melihat daftar dan detail pembayaran' },
  { name: 'payment.create', description: 'Mencatat pembayaran pesanan' },
  {
    name: 'payment.edit',
    description: 'Memperbarui data/status pembayaran',
  },
  { name: 'payment.delete', description: 'Menghapus catatan pembayaran' },

  // Pengiriman (shipment)
  { name: 'shipment.view', description: 'Melihat daftar dan detail pengiriman' },
  { name: 'shipment.create', description: 'Mencatat pengiriman pesanan' },
  {
    name: 'shipment.edit',
    description: 'Memperbarui data/status pengiriman dan nomor resi',
  },
  { name: 'shipment.delete', description: 'Menghapus catatan pengiriman' },

  // Administrasi Sistem & RBAC
  {
    name: 'user.manage',
    description: 'Mengelola pengguna dan assignment role',
  },
  {
    name: 'role.manage',
    description: 'Mengelola role serta relasi user dan permission',
  },
  { name: 'permission.manage', description: 'Mengelola daftar permission' },
];

export const SEED_ROLES: SeedRoleDefinition[] = [
  {
    name: 'admin',
    description: 'Administrator dengan akses penuh ke seluruh sistem',
  },
  {
    name: 'editor',
    description: 'Pengelola katalog buku, pengarang, kategori, dan penerbit',
  },
  {
    name: 'staff',
    description:
      'Staf operasional untuk mengelola pelanggan, pesanan, pembayaran, dan pengiriman',
  },
  {
    name: 'user',
    description:
      'Pengguna/pelanggan terdaftar yang dapat bertransaksi dan melihat katalog',
  },
];

export const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  admin: [
    'book.view',
    'book.create',
    'book.edit',
    'book.delete',
    'author.view',
    'author.create',
    'author.edit',
    'author.delete',
    'category.view',
    'category.create',
    'category.edit',
    'category.delete',
    'publisher.view',
    'publisher.create',
    'publisher.edit',
    'publisher.delete',
    'customer.view',
    'customer.create',
    'customer.edit',
    'customer.delete',
    'customer_address.view',
    'customer_address.create',
    'customer_address.edit',
    'customer_address.delete',
    'order.view',
    'order.create',
    'order.edit',
    'order.delete',
    'payment.view',
    'payment.create',
    'payment.edit',
    'payment.delete',
    'shipment.view',
    'shipment.create',
    'shipment.edit',
    'shipment.delete',
    'user.manage',
    'role.manage',
    'permission.manage',
  ],
  editor: [
    'book.view',
    'book.create',
    'book.edit.own',
    'author.view',
    'author.create',
    'author.edit',
    'category.view',
    'category.create',
    'category.edit',
    'publisher.view',
    'publisher.create',
    'publisher.edit',
  ],
  staff: [
    'book.view',
    'author.view',
    'category.view',
    'publisher.view',
    'customer.view',
    'customer.create',
    'customer.edit',
    'customer_address.view',
    'customer_address.create',
    'customer_address.edit',
    'customer_address.delete',
    'order.view',
    'order.create',
    'order.edit',
    'payment.view',
    'payment.create',
    'payment.edit',
    'shipment.view',
    'shipment.create',
    'shipment.edit',
  ],
  user: [
    'book.view',
    'author.view',
    'category.view',
    'publisher.view',
    'customer.view',
    'customer.create',
    'customer.edit',
    'customer_address.view',
    'customer_address.create',
    'customer_address.edit',
    'customer_address.delete',
    'order.view',
    'order.create',
    'payment.view',
    'payment.create',
    'shipment.view',
  ],
};
