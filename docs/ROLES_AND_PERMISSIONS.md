# Dokumentasi Role & Permission (RBAC / ABAC)

Dokumen ini menjelaskan arsitektur kontrol akses, daftar **Role**, daftar **Permission** (format `<module>.<action>`), matriks hak akses, serta aturan akses untuk seluruh endpoint (URL) pada proyek **api-a**.

---

## 1. Arsitektur Autentikasi & Otorisasi

Sistem menggunakan kombinasi **JWT Authentication**, **Database-Backed RBAC**, **CASL ABAC**, dan **Public Route Decorator**:

1. **Public Route (`@Public()`)**
   - Diterapkan pada endpoint yang dapat diakses tanpa login/role (health check, autentikasi publik, dan pembacaan katalog publik).
   - `JwtAuthGuard` dan `PermissionsGuard` otomatis melewati pemeriksaan jika handler atau controller diberi `@Public()`.
2. **JWT Authentication (`JwtAuthGuard` + `JwtStrategy`)**
   - Memverifikasi header `Authorization: Bearer <access_token>`.
   - Payload JWT hanya menyimpan `{ sub: userId }` sehingga perubahan role/permission langsung aktif dari database tanpa perlu menerbitkan token baru.
   - Mengembalikan `401 Unauthorized` jika token tidak ada, tidak valid, kedaluwarsa, atau akun dinonaktifkan (`isActive = false`).
3. **Database RBAC (`PermissionsGuard` + `@RequirePermissions`)**
   - Membaca permission aktif milik user langsung dari tabel `users` → `user_roles` → `roles` → `role_permissions` → `permissions`.
   - Nama permission disimpan di kolom `permissions.name` menggunakan format `<module>.<action>` (contoh: `book.view`, `book.create`, `book.edit`, `book.delete`, `user.manage`).
   - Mendukung **multi-role** (user boleh memiliki lebih dari satu role) dan **wildcard** (`<module>.manage`, `<module>.*`, `all.manage`, `*.*`).
   - Mengembalikan `403 Forbidden` jika user tidak memiliki permission yang diminta.
4. **Record-Level ABAC (`CaslAbilityFactory` + `BooksService`)**
   - Mendukung format permission 3 bagian `<module>.<action>.own` (contoh: `book.edit.own`).
   - Pada `PUT /books/:id` dan `PATCH /books/:id`, role `editor` hanya dapat mengubah buku yang dibuat oleh dirinya sendiri (`book.authorId === req.user.id`), sedangkan `admin` (`book.edit`) dapat mengubah semua buku.
5. **Default Role saat Registrasi**
   - Akun baru yang dibuat melalui `POST /auth/register` (atau `UsersService.create`) otomatis mendapatkan role default `user` di tabel `user_roles` selama role `user` aktif di database.

---

## 2. Daftar Role

Konfigurasi sumber kebenaran berada di [`src/common/constants/rbac.constants.ts`](../src/common/constants/rbac.constants.ts) dan di-seed melalui `npm run seed` ([`src/database/seed.ts`](../src/database/seed.ts)).

| Role | Deskripsi | Cakupan Utama |
| :--- | :--- | :--- |
| **`admin`** | Administrator dengan akses penuh ke seluruh sistem | Akses penuh CRUD ke seluruh modul (Katalog, Pelanggan, Transaksi) + manajemen `user`, `role`, dan `permission`. |
| **`editor`** | Pengelola katalog buku, pengarang, kategori, dan penerbit | Membuat & mengubah data katalog (`author`, `category`, `publisher`, `book`). Khusus edit `book`, dibatasi hanya untuk buku milik sendiri (`book.edit.own`). Tidak dapat menghapus data maupun mengakses data pelanggan/transaksi/admin. |
| **`staff`** | Staf operasional (CS / Gudang / Keuangan) | Membaca katalog, mengelola data `customer`, `customer_address`, `order`, `payment`, dan `shipment` (tanpa hak hapus pada `customer`, `order`, `payment`, `shipment`). |
| **`user`** | Pengguna / pelanggan terdaftar (role default) | Membaca katalog, membuat & memperbarui data `customer` dan `customer_address`, membuat & melihat `order`, membuat & melihat `payment`, serta melihat status `shipment`. |

---

## 3. Daftar Lengkap Permission

Format penamaan: `<module>.<action>` (RBAC) atau `<module>.<action>.own` (ABAC).

### A. Katalog Buku

| Permission | Deskripsi |
| :--- | :--- |
| `book.view` | Melihat daftar dan detail buku |
| `book.create` | Membuat data buku baru |
| `book.edit` | Memperbarui semua data buku |
| `book.edit.own` | Memperbarui buku milik sendiri (`book.authorId === userId`, ABAC) |
| `book.delete` | Menghapus data buku (soft delete) |
| `author.view` | Melihat daftar dan detail pengarang |
| `author.create` | Membuat data pengarang baru |
| `author.edit` | Memperbarui data pengarang |
| `author.delete` | Menghapus data pengarang (soft delete) |
| `category.view` | Melihat daftar dan detail kategori |
| `category.create` | Membuat kategori buku baru |
| `category.edit` | Memperbarui data kategori |
| `category.delete` | Menghapus data kategori |
| `publisher.view` | Melihat daftar dan detail penerbit |
| `publisher.create` | Membuat data penerbit baru |
| `publisher.edit` | Memperbarui data penerbit |
| `publisher.delete` | Menghapus data penerbit |

### B. Pelanggan & Alamat Pengiriman

| Permission | Deskripsi |
| :--- | :--- |
| `customer.view` | Melihat daftar dan detail pelanggan |
| `customer.create` | Membuat data pelanggan baru |
| `customer.edit` | Memperbarui data pelanggan |
| `customer.delete` | Menghapus data pelanggan (soft delete) |
| `customer_address.view` | Melihat daftar dan detail alamat pengiriman pelanggan |
| `customer_address.create` | Menambahkan alamat pengiriman pelanggan |
| `customer_address.edit` | Memperbarui alamat pengiriman pelanggan |
| `customer_address.delete` | Menghapus alamat pengiriman pelanggan |

### C. Transaksi (Pesanan, Pembayaran, Pengiriman)

| Permission | Deskripsi |
| :--- | :--- |
| `order.view` | Melihat daftar dan detail pesanan |
| `order.create` | Membuat pesanan baru (otomatis mengurangi stok buku) |
| `order.edit` | Memperbarui data/item pesanan |
| `order.delete` | Menghapus/membatalkan pesanan (mengembalikan stok buku) |
| `payment.view` | Melihat daftar dan detail pembayaran |
| `payment.create` | Mencatat pembayaran pesanan |
| `payment.edit` | Memperbarui data/status pembayaran |
| `payment.delete` | Menghapus catatan pembayaran |
| `shipment.view` | Melihat daftar dan detail pengiriman |
| `shipment.create` | Mencatat pengiriman pesanan |
| `shipment.edit` | Memperbarui data/status pengiriman dan nomor resi |
| `shipment.delete` | Menghapus catatan pengiriman |

### D. Administrasi Sistem & RBAC

| Permission | Deskripsi |
| :--- | :--- |
| `user.manage` | Mengelola pengguna (CRUD) serta pemberian/pencabutan role user |
| `role.manage` | Mengelola role (CRUD) serta relasi user dan permission pada role |
| `permission.manage` | Mengelola daftar permission (CRUD) |

> **Catatan Wildcard:** `PermissionsGuard` juga mendukung permission wildcard `<module>.manage` / `<module>.*` (semua action pada modul tertentu) dan `all.manage` / `*.*` (akses penuh ke seluruh modul).

---

## 4. Matriks Role vs Permission

| Modul | `admin` | `editor` | `staff` | `user` |
| :--- | :--- | :--- | :--- | :--- |
| **book** | `book.view`, `book.create`, `book.edit`, `book.delete` | `book.view`, `book.create`, `book.edit.own` | `book.view` | `book.view` |
| **author** | `author.view`, `author.create`, `author.edit`, `author.delete` | `author.view`, `author.create`, `author.edit` | `author.view` | `author.view` |
| **category** | `category.view`, `category.create`, `category.edit`, `category.delete` | `category.view`, `category.create`, `category.edit` | `category.view` | `category.view` |
| **publisher** | `publisher.view`, `publisher.create`, `publisher.edit`, `publisher.delete` | `publisher.view`, `publisher.create`, `publisher.edit` | `publisher.view` | `publisher.view` |
| **customer** | `customer.view`, `customer.create`, `customer.edit`, `customer.delete` | — | `customer.view`, `customer.create`, `customer.edit` | `customer.view`, `customer.create`, `customer.edit` |
| **customer_address** | `customer_address.view`, `customer_address.create`, `customer_address.edit`, `customer_address.delete` | — | `customer_address.view`, `customer_address.create`, `customer_address.edit`, `customer_address.delete` | `customer_address.view`, `customer_address.create`, `customer_address.edit`, `customer_address.delete` |
| **order** | `order.view`, `order.create`, `order.edit`, `order.delete` | — | `order.view`, `order.create`, `order.edit` | `order.view`, `order.create` |
| **payment** | `payment.view`, `payment.create`, `payment.edit`, `payment.delete` | — | `payment.view`, `payment.create`, `payment.edit` | `payment.view`, `payment.create` |
| **shipment** | `shipment.view`, `shipment.create`, `shipment.edit`, `shipment.delete` | — | `shipment.view`, `shipment.create`, `shipment.edit` | `shipment.view` |
| **user** | `user.manage` | — | — | — |
| **role** | `role.manage` | — | — | — |
| **permission** | `permission.manage` | — | — | — |

---

## 5. Matriks Akses Endpoint (URL)

### A. Publik (Tanpa Login / Tanpa Role)

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/` | Health check server |
| `POST` | `/auth/register` | Registrasi akun baru (otomatis mendapat role `user`) |
| `POST` | `/auth/login` | Login & mendapatkan JWT `access_token` + `refresh_token` |
| `POST` | `/auth/refresh` | Rotasi `refresh_token` untuk access token baru |
| `POST` | `/auth/forgot-password` | Meminta token reset password |
| `PATCH` | `/auth/password-recovery` | Mengubah password menggunakan reset token |
| `POST` | `/auth/verify-password` | Verifikasi kecocokan password |
| `GET` | `/books` | Melihat daftar katalog buku (publik) |
| `GET` | `/books/:id` | Melihat detail buku (publik) |
| `GET` | `/author` | Melihat daftar pengarang (publik) |
| `GET` | `/author/:id` | Melihat detail pengarang (publik) |
| `GET` | `/categories` | Melihat daftar kategori buku (publik) |
| `GET` | `/categories/:id` | Melihat detail kategori (publik) |
| `GET` | `/publishers` | Melihat daftar penerbit buku (publik) |
| `GET` | `/publishers/:id` | Melihat detail penerbit (publik) |

### B. Authenticated Only (Wajib Login JWT, Semua Role)

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/auth/me` | Melihat profil user yang sedang login |
| `POST` | `/auth/me` | Melihat profil user yang sedang login |
| `POST` | `/auth/logout` | Mencabut refresh token (logout) |

### C. Katalog Buku (Operasi Tulis — Wajib JWT + Permission)

| Method | Endpoint | Required Permission | Role yang Diizinkan | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/books` | `book.create` | `admin`, `editor` | `authorId` otomatis diisi `req.user.id` |
| `PUT` | `/books/:id` | `book.edit` | `admin`, `editor`* | *`editor` hanya boleh edit buku milik sendiri (`book.edit.own`, ABAC CASL) |
| `PATCH` | `/books/:id` | `book.edit` | `admin`, `editor`* | *`editor` hanya boleh edit buku milik sendiri (`book.edit.own`, ABAC CASL) |
| `DELETE` | `/books/:id` | `book.delete` | `admin` | Diverifikasi juga oleh CASL di `BooksService` |
| `POST` | `/author` | `author.create` | `admin`, `editor` | — |
| `PUT` | `/author/:id` | `author.edit` | `admin`, `editor` | — |
| `DELETE` | `/author/:id` | `author.delete` | `admin` | — |
| `POST` | `/categories` | `category.create` | `admin`, `editor` | — |
| `PUT` | `/categories/:id` | `category.edit` | `admin`, `editor` | — |
| `DELETE` | `/categories/:id` | `category.delete` | `admin` | — |
| `POST` | `/publishers` | `publisher.create` | `admin`, `editor` | — |
| `PUT` | `/publishers/:id` | `publisher.edit` | `admin`, `editor` | — |
| `DELETE` | `/publishers/:id` | `publisher.delete` | `admin` | — |

### D. Pelanggan & Alamat (Wajib JWT + Permission)

| Method | Endpoint | Required Permission | Role yang Diizinkan |
| :--- | :--- | :--- | :--- |
| `GET` | `/customers` | `customer.view` | `admin`, `staff`, `user` |
| `GET` | `/customers/:id` | `customer.view` | `admin`, `staff`, `user` |
| `POST` | `/customers` | `customer.create` | `admin`, `staff`, `user` |
| `PUT` | `/customers/:id` | `customer.edit` | `admin`, `staff`, `user` |
| `DELETE` | `/customers/:id` | `customer.delete` | `admin` |
| `GET` | `/customers/:customerId/addresses` | `customer_address.view` | `admin`, `staff`, `user` |
| `GET` | `/customers/:customerId/addresses/:id` | `customer_address.view` | `admin`, `staff`, `user` |
| `POST` | `/customers/:customerId/addresses` | `customer_address.create` | `admin`, `staff`, `user` |
| `PUT` | `/customers/:customerId/addresses/:id` | `customer_address.edit` | `admin`, `staff`, `user` |
| `DELETE` | `/customers/:customerId/addresses/:id` | `customer_address.delete` | `admin`, `staff`, `user` |

### E. Transaksi: Orders, Payments, Shipments (Wajib JWT + Permission)

| Method | Endpoint | Required Permission | Role yang Diizinkan |
| :--- | :--- | :--- | :--- |
| `GET` | `/orders` | `order.view` | `admin`, `staff`, `user` |
| `GET` | `/orders/:id` | `order.view` | `admin`, `staff`, `user` |
| `POST` | `/orders` | `order.create` | `admin`, `staff`, `user` |
| `PUT` | `/orders/:id` | `order.edit` | `admin`, `staff` |
| `DELETE` | `/orders/:id` | `order.delete` | `admin` |
| `GET` | `/payments` | `payment.view` | `admin`, `staff`, `user` |
| `GET` | `/payments/:id` | `payment.view` | `admin`, `staff`, `user` |
| `POST` | `/payments` | `payment.create` | `admin`, `staff`, `user` |
| `PUT` | `/payments/:id` | `payment.edit` | `admin`, `staff` |
| `DELETE` | `/payments/:id` | `payment.delete` | `admin` |
| `GET` | `/shipments` | `shipment.view` | `admin`, `staff`, `user` |
| `GET` | `/shipments/:id` | `shipment.view` | `admin`, `staff`, `user` |
| `POST` | `/shipments` | `shipment.create` | `admin`, `staff` |
| `PUT` | `/shipments/:id` | `shipment.edit` | `admin`, `staff` |
| `DELETE` | `/shipments/:id` | `shipment.delete` | `admin` |

### F. Administrasi Sistem & RBAC (Wajib JWT + Permission)

| Method | Endpoint | Required Permission | Role yang Diizinkan |
| :--- | :--- | :--- | :--- |
| `GET` | `/users` | `user.manage` | `admin` |
| `GET` | `/users/:id` | `user.manage` | `admin` |
| `POST` | `/users` | `user.manage` | `admin` |
| `PUT` / `PATCH` | `/users/:id` | `user.manage` | `admin` |
| `DELETE` | `/users/:id` | `user.manage` | `admin` |
| `GET` | `/users/:id/roles` | `user.manage` | `admin` |
| `POST` | `/users/:id/roles` | `user.manage` | `admin` |
| `DELETE` | `/users/:id/roles/:roleId` | `user.manage` | `admin` |
| `GET` | `/roles` | `role.manage` | `admin` |
| `GET` | `/roles/:id` | `role.manage` | `admin` |
| `POST` | `/roles` | `role.manage` | `admin` |
| `PUT` / `PATCH` | `/roles/:id` | `role.manage` | `admin` |
| `DELETE` | `/roles/:id` | `role.manage` | `admin` |
| `GET` | `/roles/:id/users` | `role.manage` | `admin` |
| `POST` | `/roles/:id/users/:userId` | `role.manage` | `admin` |
| `DELETE` | `/roles/:id/users/:userId` | `role.manage` | `admin` |
| `GET` | `/roles/:id/permissions` | `role.manage` | `admin` |
| `POST` | `/roles/:id/permissions` | `role.manage` | `admin` |
| `POST` | `/roles/:id/permissions/:permissionId` | `role.manage` | `admin` |
| `DELETE` | `/roles/:id/permissions/:permissionId` | `role.manage` | `admin` |
| `GET` | `/permissions` | `permission.manage` | `admin` |
| `GET` | `/permissions/:id` | `permission.manage` | `admin` |
| `POST` | `/permissions` | `permission.manage` | `admin` |
| `PUT` / `PATCH` | `/permissions/:id` | `permission.manage` | `admin` |
| `DELETE` | `/permissions/:id` | `permission.manage` | `admin` |

---

## 6. Menjalankan Seed & Menguji Akses

1. Pastikan migrasi database sudah dijalankan:
   ```bash
   npm run migration:run
   ```
2. Jalankan seed RBAC (idempotent — aman dijalankan ulang kapan saja untuk menambahkan role/permission dan akun demo):
   ```bash
   npm run seed
   ```
   Akun demo yang otomatis dibuat untuk pengujian seluruh role:

   | Role | Email | Password | Catatan |
   | :--- | :--- | :--- | :--- |
   | `admin` | `admin@mail.com` | `admin123456` | Bisa diubah via env `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` |
   | `editor` | `editor@mail.com` | `editor123456` | Pengelola katalog buku (`book.edit.own`) |
   | `staff` | `staff@mail.com` | `staff123456` | Staf operasional pelanggan, order, payment, shipment |
   | `user` | `user@mail.com` | `user123456` | Pelanggan terdaftar |
3. Contoh pengujian akses:
   - **Publik (tanpa token):** `GET /books`, `GET /categories`, `GET /publishers`, `GET /author` → `200 OK`.
   - **Tanpa token ke route terlindungi:** `GET /orders` atau `POST /books` → `401 Unauthorized`.
   - **Role `user` mencoba menghapus order (`DELETE /orders/:id`) atau membuat buku (`POST /books`):** → `403 Forbidden`.
   - **Role `editor` mencoba mengedit buku milik orang lain (`PUT /books/:id`):** → `403 Forbidden` (ABAC CASL `book.edit.own`).
   - **Role `admin` mengakses `/users`, `/roles`, `/permissions`, dan seluruh modul:** → `200 OK` / `201 Created`.
