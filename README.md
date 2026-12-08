<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## 🗄️ Database Migration (TypeORM)

Proyek ini menggunakan **TypeORM Migration** untuk mengelola skema database secara terstruktur dan aman.

> [!IMPORTANT]
> Pastikan `synchronize: false` di [src/app.module.ts](src/app.module.ts) agar perubahan entity tidak langsung mengubah database otomatis tanpa melalui file migrasi.

---

### 📋 Ringkasan Perintah (Cheat Sheet)

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run migration:generate -- ./src/migrations/<NamaMigrasi>` | Membuat file migrasi baru berdasarkan perbedaan antara entity kode dan database. |
| `npm run migration:show` | Melihat daftar seluruh migrasi dan statusnya (`[ ]` pending, `[X]` executed). |
| `npm run migration:run` | Menjalankan seluruh file migrasi yang pending ke database. |
| `npm run migration:revert` | Membatalkan/rollback satu migrasi terakhir yang sudah dijalankan. |
| `npm run schema:drop` | Menghapus seluruh tabel di database (gunakan dengan hati-hati). |

---

### 🔄 Alur Sehari-hari (Ketika Menambah / Mengubah Entity)

Gunakan alur ini setiap kali Anda menambah kolom baru, tabel baru, atau mengubah tipe data pada file `.entity.ts`:

1. **Ubah file entity** yang diinginkan (contoh: menambahkan kolom di `src/users/entities/user.entity.ts`).
2. **Generate file migrasi:**
   ```bash
   npm run migration:generate -- ./src/migrations/AddFotoAndIsActiveToUser
   ```
   *File baru `[timestamp]-AddFotoAndIsActiveToUser.ts` akan otomatis dibuat di folder `src/migrations/`.*
3. **Review isi file migrasi** di folder `src/migrations/` untuk memastikan query SQL `up()` dan `down()` sudah sesuai ekspektasi.
4. **Cek status migrasi:**
   ```bash
   npm run migration:show
   # Output: [ ] AddFotoAndIsActiveToUser (pending)
   ```
5. **Jalankan migrasi ke database:**
   ```bash
   npm run migration:run
   ```
6. **Verifikasi kembali:**
   ```bash
   npm run migration:show
   # Output: [X] 1 AddFotoAndIsActiveToUser (sudah aktif)
   ```

---

### 🚀 Alur Memulai Dari Awal (Reset & Fresh Initial Migration)

Gunakan alur ini jika Anda ingin mengosongkan database dan membuat satu file migrasi awal yang bersih (*Initial Migration*) yang mencakup seluruh entity:

1. **Hapus seluruh file migrasi lama:**
   ```bash
   rm -rf src/migrations/* dist/migrations/*
   ```
2. **Kosongkan database:**
   ```bash
   npm run schema:drop
   ```
   *Atau jika ingin me-reset container Docker:*
   ```bash
   docker compose down -v && docker compose up -d
   ```
3. **Generate Initial Migration:**
   ```bash
   npm run migration:generate -- ./src/migrations/InitialMigration
   ```
   *TypeORM akan membuat file SQL yang mencakup pembuatan semua tabel, relasi foreign key, constraint, dan index dari awal.*
4. **Jalankan migrasi ke database:**
   ```bash
   npm run migration:run
   ```
5. **Cek status:**
   ```bash
   npm run migration:show
   ```

---

### ⚠️ Tips & Troubleshooting

1. **Pesan "No changes in database schema were found":**
   Pesan ini muncul jika tidak ada perbedaan antara file entity dan database. Hal ini biasanya terjadi jika:
   - Anda belum mengubah file entity.
   - Atau `synchronize: true` aktif saat `nest start --watch`, sehingga database sudah disinkronkan otomatis sebelum perintah generate dijalankan. Pastikan `synchronize: false` di `src/app.module.ts`.
2. **Naming Convention Kolom:**
   Secara default, PostgreSQL peka huruf besar/kecil (*case-sensitive*) jika menggunakan camelCase. Disarankan selalu menyertakan opsi `name` berformat `snake_case` pada decorator `@Column`:
   ```typescript
   @Column({ name: 'is_active', type: 'boolean', default: true })
   isActive: boolean;
   ```

---

## 🌱 Seeder Sample Data (Roles, Permissions & Akun Demo)

Proyek ini menyediakan script seeder ([`src/database/seed.ts`](./src/database/seed.ts)) yang bersifat **idempotent** (aman dijalankan berulang kali tanpa duplikasi) untuk mengisi data awal RBAC beserta akun demo agar aplikasi dapat langsung diuji setelah `git clone`.

### Cara Menjalankan Setelah Clone

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Nyalakan PostgreSQL** (misalnya via Docker Compose) dan pastikan file `.env` sudah dikonfigurasi:
   ```bash
   docker compose up -d
   ```
3. **Jalankan migrasi database:**
   ```bash
   npm run migration:run
   ```
4. **Jalankan seeder sample data (role, permission, dan akun demo):**
   ```bash
   npm run seed
   ```
5. **Jalankan server:**
   ```bash
   npm run start:dev
   ```

### Data yang Otomatis Diisi oleh `npm run seed`

- **40 Permissions** berformat `<module>.<action>` (contoh: `book.view`, `book.create`, `book.edit`, `book.edit.own`, `book.delete`, `order.create`, `user.manage`, dll.).
- **4 Roles** (`admin`, `editor`, `staff`, `user`) beserta relasinya di tabel `role_permissions`.
- **4 Akun Demo** (sudah terhubung ke tabel `user_roles`):

| Role | Email | Password | Hak Akses Utama |
| :--- | :--- | :--- | :--- |
| `admin` | `admin@mail.com` | `admin123456` | Akses penuh ke seluruh modul + manajemen user, role, & permission *(bisa diubah via env `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD`)* |
| `editor` | `editor@mail.com` | `editor123456` | Mengelola katalog buku (`book`, `author`, `category`, `publisher`); edit buku dibatasi hanya milik sendiri (`book.edit.own`) |
| `staff` | `staff@mail.com` | `staff123456` | Staf operasional untuk mengelola `customer`, `customer_address`, `order`, `payment`, dan `shipment` |
| `user` | `user@mail.com` | `user123456` | Pelanggan terdaftar (membaca katalog, mengelola data pelanggan/alamat, membuat order & payment, melihat shipment) |

> Lihat rincian lengkap daftar permission dan matriks akses per URL di [`docs/ROLES_AND_PERMISSIONS.md`](./docs/ROLES_AND_PERMISSIONS.md).

---

## 📚 API Specification

- **Dokumentasi Role & Permission (RBAC/ABAC):** [`docs/ROLES_AND_PERMISSIONS.md`](./docs/ROLES_AND_PERMISSIONS.md)
- **OpenAPI spec RBAC:** [`openapi.yaml`](./openapi.yaml)
- **Base URL:** `http://localhost:3000` (sesuai `PORT` pada `.env`)
- **Content-Type:** `application/json`
- **Validasi Global:** `ValidationPipe` aktif (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) — field yang tidak ada di DTO akan ditolak dengan HTTP `400 Bad Request`.

### Format Response Standar

Seluruh response sukses dibungkus otomatis oleh `TransformResponseInterceptor`:

```json
{
  "success": true,
  "message": "Data berhasil diambil",
  "statusCode": 200,
  "data": {}
}
```

### Kode Status HTTP Umum

| Status | Keterangan |
| :--- | :--- |
| `200 OK` | Permintaan berhasil (`GET`, `PUT`, `PATCH`, `DELETE`, `POST` auth tertentu). |
| `201 Created` | Data baru berhasil dibuat (`POST`). |
| `400 Bad Request` | Validasi DTO gagal, stok tidak cukup, atau token reset tidak valid. |
| `401 Unauthorized` | Email/password salah atau akun tidak aktif. |
| `404 Not Found` | Data atau relasi yang diminta tidak ditemukan. |
| `409 Conflict` | Data duplikat (mis. email, nama kategori, atau payment/shipment untuk order yang sama). |

---

### 1. Auth (`/auth`)

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Mendaftarkan user baru (password di-hash dengan `scrypt`). | `201` |
| `POST` | `/auth/login` | Login user dan menghasilkan `accessToken` (JWT HS256). | `200` |
| `POST` | `/auth/forgot-password` | Membuat `resetToken` (berlaku 15 menit) untuk reset password. | `200` |
| `PATCH` | `/auth/password-recovery` | Mengubah password menggunakan `resetToken`. | `200` |
| `POST` | `/auth/verify-password` | Memverifikasi kecocokan password terhadap hash di database. | `200` |

**Contoh Payload `POST /auth/register`**
```json
{
  "nama": "Budi Santoso",
  "email": "budi@example.com",
  "phone": "081234567890",
  "alamat": "Jl. Merdeka No. 1, Tegal",
  "foto": "budi.jpg",
  "password": "password123",
  "confirmPassword": "password123"
}
```
*Field opsional: `foto`.*

**Contoh Payload `POST /auth/login` & `POST /auth/verify-password`**
```json
{
  "email": "budi@example.com",
  "password": "password123"
}
```

**Contoh Payload `POST /auth/forgot-password`**
```json
{
  "email": "budi@example.com"
}
```

**Contoh Payload `PATCH /auth/password-recovery`**
```json
{
  "email": "budi@example.com",
  "resetToken": "<token-dari-forgot-password>",
  "newPassword": "newpassword123",
  "confirmPassword": "newpassword123"
}
```

---

### 2. Categories (`/categories`)

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/categories` | Menampilkan semua kategori (urut `createdAt DESC`). | `200` |
| `GET` | `/categories/:id` | Menampilkan detail kategori berdasarkan UUID. | `200` |
| `POST` | `/categories` | Menambahkan kategori baru (`name` harus unik). | `201` |
| `PUT` | `/categories/:id` | Mengubah data kategori berdasarkan UUID. | `200` |
| `DELETE` | `/categories/:id` | Menghapus kategori berdasarkan UUID. | `200` |

**Contoh Payload `POST /categories` & `PUT /categories/:id`**
```json
{
  "name": "Programming"
}
```

---

### 3. Publishers (`/publishers`)

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/publishers` | Menampilkan semua penerbit (urut `createdAt DESC`). | `200` |
| `GET` | `/publishers/:id` | Menampilkan detail penerbit berdasarkan UUID. | `200` |
| `POST` | `/publishers` | Menambahkan penerbit baru. | `201` |
| `PUT` | `/publishers/:id` | Mengubah data penerbit berdasarkan UUID. | `200` |
| `DELETE` | `/publishers/:id` | Menghapus penerbit berdasarkan UUID. | `200` |

**Contoh Payload `POST /publishers` & `PUT /publishers/:id`**
```json
{
  "name": "Gramedia Pustaka Utama"
}
```

---

### 4. Authors (`/author`)

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/author` | Menampilkan semua pengarang (urut `createdAt DESC`). | `200` |
| `GET` | `/author/:id` | Menampilkan detail pengarang berdasarkan UUID. | `200` |
| `POST` | `/author` | Menambahkan pengarang baru. | `201` |
| `PUT` | `/author/:id` | Mengubah data pengarang berdasarkan UUID. | `200` |
| `DELETE` | `/author/:id` | Menghapus pengarang (`softDelete`). | `200` |

**Contoh Payload `POST /author` & `PUT /author/:id`**
```json
{
  "nama_pengarang": "Andrea Hirata",
  "foto": "andrea.jpg",
  "alamat": "Belitung"
}
```

---

### 5. Books (`/books`)

Menyimpan data buku beserta relasi many-to-many ke tabel `book_authors` menggunakan transaksi (`dataSource.transaction`).

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/books` | Menampilkan semua buku beserta relasi `category`, `publisher`, dan `bookAuthors.author`. | `200` |
| `GET` | `/books/:id` | Menampilkan detail buku beserta relasinya. | `200` |
| `POST` | `/books` | Menambahkan buku baru dan menyimpan `authorIds` ke `book_authors`. | `201` |
| `PUT` | `/books/:id` | Mengubah buku dan memperbarui relasi di `book_authors`. | `200` |
| `DELETE` | `/books/:id` | Menghapus buku (`softDelete`). | `200` |

**Contoh Payload `POST /books` & `PUT /books/:id`**
```json
{
  "title": "Clean Code",
  "isbn": "978-0132350884",
  "publishedYear": 2008,
  "isAvailable": true,
  "stock": 10,
  "price": 150000,
  "categoryId": "<uuid-category>",
  "publisherId": "<uuid-publisher>",
  "authorIds": [
    "<uuid-author-1>",
    "<uuid-author-2>"
  ]
}
```
*Field opsional: `isAvailable` (default `true`), `publisherId` (nullable).*

---

### 6. Customers (`/customers`)

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/customers` | Menampilkan semua customer beserta daftar `addresses`. | `200` |
| `GET` | `/customers/:id` | Menampilkan detail customer beserta daftar `addresses`. | `200` |
| `POST` | `/customers` | Menambahkan customer baru. | `201` |
| `PUT` | `/customers/:id` | Mengubah data customer berdasarkan UUID. | `200` |
| `DELETE` | `/customers/:id` | Menghapus customer (`softDelete`). | `200` |

**Contoh Payload `POST /customers` & `PUT /customers/:id`**
```json
{
  "nama": "Budi Santoso",
  "email": "budi@example.com",
  "phone": "081234567890",
  "password": "password123",
  "alamat": "Tegal"
}
```

---

### 7. Customer Addresses (`/customers/:customerId/addresses`)

Nested resource di bawah `CustomersModule` untuk menyimpan beberapa alamat pengiriman milik satu customer.

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/customers/:customerId/addresses` | Menampilkan semua alamat milik customer. | `200` |
| `GET` | `/customers/:customerId/addresses/:id` | Menampilkan detail alamat milik customer. | `200` |
| `POST` | `/customers/:customerId/addresses` | Menambahkan alamat baru untuk customer. | `201` |
| `PUT` | `/customers/:customerId/addresses/:id` | Mengubah alamat milik customer. | `200` |
| `DELETE` | `/customers/:customerId/addresses/:id` | Menghapus alamat milik customer. | `200` |

**Contoh Payload `POST /customers/:customerId/addresses` & `PUT /customers/:customerId/addresses/:id`**
```json
{
  "recipientName": "Budi Santoso",
  "phone": "081234567890",
  "address": "Jl. Merdeka No. 10, RT 01/RW 02",
  "city": "Tegal",
  "postalCode": "52111"
}
```

---

### 8. Orders (`/orders`)

Seluruh operasi tulis (`POST`, `PUT`, `DELETE`) menggunakan **ACID Transaction** (`dataSource.transaction`) dengan `pessimistic_write` lock pada tabel `books`:
- `POST /orders`: menyimpan header ke `orders`, detail ke `order_items` (snapshot harga dari `books.price`), dan mengurangi `books.stock`.
- `PUT /orders/:id`: mengembalikan stok item lama, memvalidasi & mengurangi stok item baru, lalu mengganti `order_items` dan `totalAmount`.
- `DELETE /orders/:id`: mengembalikan `books.stock` lalu menghapus `order_items` dan `orders`.

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/orders` | Menampilkan semua order beserta `customer` dan `items.book`. | `200` |
| `GET` | `/orders/:id` | Menampilkan detail order beserta `customer` dan `items.book`. | `200` |
| `POST` | `/orders` | Membuat order baru + `order_items` + mengurangi stok buku. | `201` |
| `PUT` | `/orders/:id` | Mengubah order + memperbarui `order_items` + menyesuaikan stok buku. | `200` |
| `DELETE` | `/orders/:id` | Menghapus order + mengembalikan stok buku. | `200` |

**Contoh Payload `POST /orders` & `PUT /orders/:id`**
```json
{
  "customerId": "<uuid-customer>",
  "orderNumber": "ORDER-001",
  "status": "pending",
  "shippingRecipientName": "Budi Santoso",
  "shippingPhone": "081234567890",
  "shippingAddress": "Jl. Merdeka No. 10, RT 01/RW 02",
  "shippingCity": "Tegal",
  "shippingPostalCode": "52111",
  "items": [
    {
      "bookId": "<uuid-book>",
      "quantity": 2
    }
  ]
}
```
*Field opsional: `status` (`pending` \| `paid` \| `processing` \| `shipped` \| `completed` \| `cancelled` — pada `POST` selalu diawali `pending`), `items[].price` (opsional, harga selalu di-snapshot dari database).*

---

### 9. Payments (`/payments`)

Relasi 1-to-1 terhadap `orders` (1 order maksimal 1 data pembayaran). Menggunakan transaksi untuk menyinkronkan `orders.status` (`paid` → `OrderStatus.PAID`, `refunded` → `OrderStatus.CANCELLED`).

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/payments` | Menampilkan semua data pembayaran beserta relasi `order`. | `200` |
| `GET` | `/payments/:id` | Menampilkan detail pembayaran berdasarkan UUID. | `200` |
| `POST` | `/payments` | Menambahkan data pembayaran baru dan menyinkronkan status order. | `201` |
| `PUT` | `/payments/:id` | Mengubah data pembayaran dan menyinkronkan status order. | `200` |
| `DELETE` | `/payments/:id` | Menghapus data pembayaran berdasarkan UUID. | `200` |

**Contoh Payload `POST /payments` & `PUT /payments/:id`**
```json
{
  "orderId": "<uuid-order>",
  "paymentMethod": "bank_transfer",
  "amount": 300000,
  "status": "paid"
}
```
*Field opsional: `amount` (default mengikuti `order.totalAmount`), `status` (`pending` \| `paid` \| `failed` \| `refunded`, default `pending`), `paidAt` (ISO date string, terisi otomatis jika status `paid`).*

---

### 10. Shipments (`/shipments`)

Relasi 1-to-1 terhadap `orders` (1 order maksimal 1 data pengiriman). Menggunakan transaksi untuk menyinkronkan `orders.status` (`shipped` → `OrderStatus.SHIPPED`, `delivered` → `OrderStatus.COMPLETED`).

| Method | Endpoint | Deskripsi | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/shipments` | Menampilkan semua data pengiriman beserta relasi `order`. | `200` |
| `GET` | `/shipments/:id` | Menampilkan detail pengiriman berdasarkan UUID. | `200` |
| `POST` | `/shipments` | Menambahkan data pengiriman baru dan menyinkronkan status order. | `201` |
| `PUT` | `/shipments/:id` | Mengubah data pengiriman dan menyinkronkan status order. | `200` |
| `DELETE` | `/shipments/:id` | Menghapus data pengiriman berdasarkan UUID. | `200` |

**Contoh Payload `POST /shipments` & `PUT /shipments/:id`**
```json
{
  "orderId": "<uuid-order>",
  "courier": "JNE",
  "trackingNumber": "JNE123456789",
  "status": "shipped"
}
```
*Field opsional: `trackingNumber`, `status` (`pending` \| `shipped` \| `delivered` \| `returned`, default `pending`), `shippedAt` (terisi otomatis saat `shipped`/`delivered`), `deliveredAt` (terisi otomatis saat `delivered`).*

---

### 11. Roles & Permissions (`/roles`, `/permissions`)

Role dan permission dihapus secara soft delete. Assignment menggunakan UUID user, role, dan permission.

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/roles` | Menampilkan semua role yang belum dihapus. |
| `GET` | `/roles/:id` | Menampilkan detail role. |
| `POST` | `/roles` | Membuat role. |
| `PUT` | `/roles/:id` | Mengubah role. |
| `DELETE` | `/roles/:id` | Menghapus role. |
| `GET` | `/permissions` | Menampilkan semua permission yang belum dihapus. |
| `GET` | `/permissions/:id` | Menampilkan detail permission. |
| `POST` | `/permissions` | Membuat permission. |
| `PUT` | `/permissions/:id` | Mengubah permission. |
| `DELETE` | `/permissions/:id` | Menghapus permission. |
| `GET` | `/roles/:id/users` | Menampilkan user yang memiliki role. |
| `POST` | `/roles/:id/users/:userId` | Assign user ke role. |
| `DELETE` | `/roles/:id/users/:userId` | Menghapus assignment user dari role. |
| `GET` | `/roles/:id/permissions` | Menampilkan permission pada role. |
| `POST` | `/roles/:id/permissions/:permissionId` | Assign permission ke role. |
| `DELETE` | `/roles/:id/permissions/:permissionId` | Menghapus permission dari role. |

Payload untuk membuat role maupun permission: `name` wajib; `description` dan `isActive` opsional. `PUT` menerima sebagian field yang sama.

```json
{
  "name": "admin",
  "description": "Administrator",
  "isActive": true
}
```

---

### 🧭 Urutan Pengujian yang Disarankan (End-to-End)

1. `POST /auth/register` → `POST /auth/login` (uji autentikasi user)
2. `POST /categories`, `POST /publishers`, dan `POST /author` (siapkan master data)
3. `POST /books` menggunakan `categoryId`, `publisherId`, dan `authorIds` (cek relasi `book_authors`)
4. `POST /customers` → `POST /customers/:customerId/addresses` (siapkan pelanggan & alamat pengiriman)
5. `POST /orders` menggunakan `customerId`, salinan alamat pengiriman, dan `items` (cek `order_items` & pengurangan `books.stock`)
6. `POST /payments` dengan `status: "paid"` (cek `orders.status` berubah menjadi `paid`)
7. `POST /shipments` dengan `status: "shipped"`, lalu `PUT /shipments/:id` dengan `status: "delivered"` (cek `orders.status` berubah ke `shipped` → `completed`)

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/overview) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
