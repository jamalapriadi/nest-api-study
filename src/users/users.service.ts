import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { DEFAULT_USER_ROLE } from '../common/constants/rbac.constants.js';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './entities/user.entity.js';

// Tipe User tanpa properti `password`, aman untuk dikirim ke client sebagai response
export type SafeUser = Omit<User, 'password'>;

/**
 * Konfigurasi parameter hashing Argon2id sesuai rekomendasi minimum OWASP:
 * - type: argon2id (tahan terhadap serangan GPU maupun side-channel)
 * - memoryCost: 19456 KiB (~19 MiB memori)
 * - timeCost: 2 iterasi
 * - parallelism: 1 thread
 */
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

/**
 * UsersService mengelola seluruh logika bisnis terkait akun pengguna (CRUD),
 * hashing password dengan Argon2id, pengambilan permission RBAC dari database,
 * serta pemberian/pencabutan role pada user.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}

  /**
   * Membuat akun user baru.
   * 1. Cek apakah email sudah terdaftar.
   * 2. Hash password menggunakan Argon2id sebelum disimpan.
   * 3. Simpan ke database dan tangani error unique constraint (kode PostgreSQL 23505).
   * 4. Kembalikan data user tanpa field `password`.
   */
  async create(data: CreateUserDto): Promise<SafeUser> {
    const existing = await this.findByEmail(data.email);
    if (existing) {
      throw new ConflictException(`Email ${data.email} sudah digunakan`);
    }

    // Password asli tidak pernah disimpan; hanya hasil hash Argon2id yang masuk ke database
    const passwordHash = await argon2.hash(data.password, ARGON2_OPTIONS);

    const user = this.userRepository.create({
      nama: data.nama,
      email: data.email,
      password: passwordHash,
      phone: data.phone ?? '',
      alamat: data.alamat ?? '',
      foto: data.foto,
      isActive: data.isActive ?? true,
    });

    try {
      const saved = await this.userRepository.save(user);

      // Berikan role default ('user') secara otomatis jika tersedia dan aktif di database
      const defaultRole = await this.roleRepository.findOneBy({
        name: DEFAULT_USER_ROLE,
        isActive: true,
      });
      if (defaultRole) {
        const existingRole = await this.userRoleRepository.findOneBy({
          userId: saved.id,
          roleId: defaultRole.id,
        });
        if (!existingRole) {
          await this.userRoleRepository.save(
            this.userRoleRepository.create({
              userId: saved.id,
              roleId: defaultRole.id,
            }),
          );
        }
      }

      return this.sanitizeUser(saved);
    } catch (error: unknown) {
      // Menangani race condition jika dua request mendaftarkan email yang sama secara bersamaan
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(`Email ${data.email} sudah digunakan`);
      }
      throw error;
    }
  }

  /**
   * Mengambil seluruh daftar user beserta relasi role-nya, diurutkan dari yang terbaru.
   * Password tidak ikut terambil karena `select: false` pada entity User.
   */
  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      relations: { roles: { role: true } },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Mencari satu user berdasarkan ID beserta role-nya.
   * Melempar NotFoundException (404) jika user tidak ditemukan.
   */
  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { roles: { role: true } },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    return user;
  }

  /**
   * Mencari user berdasarkan email TANPA mengambil kolom password.
   * Digunakan untuk cek duplikasi email saat register atau fitur lupa password.
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
    });
  }

  /**
   * Mencari user berdasarkan email DENGAN mengambil kolom password secara eksplisit.
   * Digunakan khusus saat login dan verifikasi password karena entity memakai `select: false`.
   */
  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password') // Meminta kolom password secara eksplisit
      .where('user.email = :email', { email })
      .getOne();
  }

  /**
   * Memperbarui data user berdasarkan ID.
   * Jika email diubah, dicek dulu agar tidak bentrok dengan user lain.
   * Jika password diubah, otomatis di-hash ulang menggunakan Argon2id.
   */
  async update(id: string, dto: UpdateUserDto): Promise<SafeUser> {
    const user = await this.findById(id);

    if (dto.email && dto.email !== user.email) {
      const existing = await this.findByEmail(dto.email);
      if (existing) {
        throw new ConflictException(`Email ${dto.email} sudah digunakan`);
      }
    }

    // Hanya memperbarui field yang dikirim oleh client
    const updatePayload: Partial<User> = {
      ...(dto.nama !== undefined ? { nama: dto.nama } : {}),
      ...(dto.email !== undefined ? { email: dto.email } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      ...(dto.alamat !== undefined ? { alamat: dto.alamat } : {}),
      ...(dto.foto !== undefined ? { foto: dto.foto } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    };

    if (dto.password) {
      updatePayload.password = await argon2.hash(dto.password, ARGON2_OPTIONS);
    }

    const merged = this.userRepository.merge(user, updatePayload);
    const saved = await this.userRepository.save(merged);
    return this.sanitizeUser(saved);
  }

  /**
   * Helper untuk memperbarui password user (digunakan oleh fitur password recovery di AuthService).
   */
  async updatePassword(id: string, newPlainPassword: string): Promise<void> {
    const passwordHash = await argon2.hash(newPlainPassword, ARGON2_OPTIONS);
    await this.userRepository.update({ id }, { password: passwordHash });
  }

  /**
   * Menghapus user secara soft delete (mengisi kolom `deleted_at`).
   */
  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    await this.findById(id);
    await this.userRepository.softDelete(id);

    return {
      message: `User ${id} berhasil dihapus`,
      deletedId: id,
    };
  }

  /**
   * Mengambil seluruh role dan permission aktif milik user langsung dari database.
   * Dipanggil oleh PermissionsGuard (RBAC) dan CaslAbilityFactory (ABAC) pada setiap request
   * agar perubahan hak akses langsung berlaku tanpa perlu menerbitkan JWT baru.
   */
  async findUserPermissions(userId: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      // Gabungkan user -> user_roles -> roles (hanya role yang aktif)
      .leftJoin('user.roles', 'userRole')
      .leftJoin('userRole.role', 'role', 'role.isActive = :roleActive', {
        roleActive: true,
      })
      // Gabungkan roles -> role_permissions -> permissions (hanya permission yang aktif)
      .leftJoin('role.permissions', 'rolePermission')
      .leftJoin(
        'rolePermission.permission',
        'permission',
        'permission.isActive = :permissionActive',
        { permissionActive: true },
      )
      // Pilih kolom minimal yang dibutuhkan agar query tetap ringan
      .select([
        'user.id',
        'userRole.userId',
        'userRole.roleId',
        'role.id',
        'role.name',
        'rolePermission.roleId',
        'rolePermission.permissionId',
        'permission.id',
        'permission.name',
      ])
      .where('user.id = :userId', { userId })
      .andWhere('user.isActive = :userActive', { userActive: true })
      .getOne();
  }

  /**
   * Melihat daftar role yang dimiliki oleh seorang user.
   */
  async getRoles(userId: string): Promise<UserRole[]> {
    await this.findById(userId);
    return this.userRoleRepository.find({
      where: { userId },
      relations: { role: true },
    });
  }

  /**
   * Memberikan sebuah role kepada user (menyimpan relasi ke tabel `user_roles`).
   * Bersifat idempotent: jika user sudah memiliki role tersebut, langsung kembalikan relasinya.
   */
  async assignRole(userId: string, roleId: string): Promise<UserRole> {
    await this.findById(userId);

    const role = await this.roleRepository.findOneBy({ id: roleId });
    if (!role) {
      throw new NotFoundException(`Role ${roleId} tidak ditemukan`);
    }

    const existing = await this.userRoleRepository.findOneBy({
      userId,
      roleId,
    });
    if (existing) {
      return existing;
    }

    const relation = this.userRoleRepository.create({ userId, roleId });
    return this.userRoleRepository.save(relation);
  }

  /**
   * Mencabut sebuah role dari user (menghapus baris pada tabel `user_roles`).
   */
  async removeRole(
    userId: string,
    roleId: string,
  ): Promise<{ message: string }> {
    await this.findById(userId);

    const existing = await this.userRoleRepository.findOneBy({
      userId,
      roleId,
    });
    if (!existing) {
      throw new NotFoundException('User tidak memiliki role tersebut');
    }

    await this.userRoleRepository.delete({ userId, roleId });
    return { message: 'Role berhasil dicabut dari user' };
  }

  /**
   * Menghapus properti `password` dari objek User sebelum dikembalikan ke controller/client.
   */
  private sanitizeUser(user: User): SafeUser {
    const { password: _, ...safeUser } = user;
    return safeUser;
  }
}
