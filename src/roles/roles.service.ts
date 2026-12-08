import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';

/**
 * Service untuk mengelola logika bisnis Role (peran pengguna) dalam sistem RBAC,
 * termasuk CRUD role serta pengaturan relasi role dengan User dan Permission.
 */
@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  /**
   * Mengambil seluruh daftar role, diurutkan dari yang paling baru dibuat.
   */
  findAll(): Promise<Role[]> {
    return this.roleRepository.find({ order: { createdAt: 'DESC' } });
  }

  /**
   * Mencari satu role berdasarkan ID.
   * Melempar NotFoundException jika role tidak ditemukan.
   */
  async findById(id: string): Promise<Role> {
    const role = await this.roleRepository.findOneBy({ id });
    if (!role) {
      throw new NotFoundException(`Role ${id} tidak ditemukan`);
    }

    return role;
  }

  /**
   * Membuat role baru setelah memvalidasi bahwa nama role belum pernah dipakai.
   */
  async create(dto: CreateRoleDto): Promise<Role> {
    // Sertakan data soft-delete (withDeleted) agar tidak melanggar constraint unique di database
    const existingRole = await this.roleRepository.findOne({
      where: { name: dto.name },
      withDeleted: true,
    });
    if (existingRole) {
      throw new ConflictException(`Role ${dto.name} sudah ada`);
    }

    return this.roleRepository.save(this.roleRepository.create(dto));
  }

  /**
   * Memperbarui data role berdasarkan ID.
   * Jika nama role diubah, dilakukan pengecekan duplikasi terlebih dahulu.
   */
  async update(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.findById(id);

    if (dto.name && dto.name !== role.name) {
      const existingRole = await this.roleRepository.findOne({
        where: { name: dto.name },
        withDeleted: true,
      });
      if (existingRole) {
        throw new ConflictException(`Role ${dto.name} sudah ada`);
      }
    }

    // Gabungkan field baru dari DTO ke entity role lalu simpan
    return this.roleRepository.save(this.roleRepository.merge(role, dto));
  }

  /**
   * Menghapus role secara soft-delete berdasarkan ID.
   */
  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    await this.findById(id);
    await this.roleRepository.softDelete(id);

    return { message: `Role ${id} berhasil dihapus`, deletedId: id };
  }

  /**
   * Mengambil daftar user yang tergabung dalam role tertentu.
   * Hanya memilih kolom user yang aman ditampilkan (tanpa password).
   */
  async getUsers(roleId: string): Promise<UserRole[]> {
    await this.findById(roleId);

    return this.userRoleRepository.find({
      where: { roleId },
      relations: { user: true },
      select: {
        roleId: true,
        userId: true,
        user: {
          id: true,
          nama: true,
          email: true,
          phone: true,
          isActive: true,
        },
      },
      order: { userId: 'ASC' },
    });
  }

  /**
   * Menambahkan (assign) seorang user ke dalam role tertentu.
   */
  async assignUser(roleId: string, userId: string): Promise<UserRole> {
    // Pastikan role dan user keduanya valid
    await this.findById(roleId);
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`User ${userId} tidak ditemukan`);
    }

    // Cegah duplikasi relasi user-role
    const existingAssignment = await this.userRoleRepository.findOneBy({
      roleId,
      userId,
    });
    if (existingAssignment) {
      throw new ConflictException('User sudah ditambahkan ke role ini');
    }

    return this.userRoleRepository.save(
      this.userRoleRepository.create({ roleId, userId }),
    );
  }

  /**
   * Mencabut/menghapus seorang user dari role tertentu.
   */
  async removeUser(
    roleId: string,
    userId: string,
  ): Promise<{ message: string }> {
    await this.findById(roleId);
    const assignment = await this.userRoleRepository.findOneBy({
      roleId,
      userId,
    });
    if (!assignment) {
      throw new NotFoundException('User tidak terdaftar pada role ini');
    }

    // Hapus baris relasi di tabel pivot user_roles
    await this.userRoleRepository.delete({ roleId, userId });
    return { message: 'User berhasil dihapus dari role' };
  }

  /**
   * Mengambil daftar permission yang dimiliki oleh role tertentu.
   */
  async getPermissions(roleId: string): Promise<RolePermission[]> {
    await this.findById(roleId);

    return this.rolePermissionRepository.find({
      where: { roleId },
      relations: { permission: true },
      select: {
        roleId: true,
        permissionId: true,
        permission: {
          id: true,
          name: true,
          description: true,
          isActive: true,
        },
      },
      order: { permissionId: 'ASC' },
    });
  }

  /**
   * Memberikan (assign) suatu permission kepada role tertentu.
   */
  async assignPermission(
    roleId: string,
    permissionId: string,
  ): Promise<RolePermission> {
    // Pastikan role dan permission keduanya ada di database
    await this.findById(roleId);
    const permission = await this.permissionRepository.findOneBy({
      id: permissionId,
    });
    if (!permission) {
      throw new NotFoundException(
        `Permission ${permissionId} tidak ditemukan`,
      );
    }

    // Cegah duplikasi relasi role-permission
    const existingAssignment = await this.rolePermissionRepository.findOneBy({
      roleId,
      permissionId,
    });
    if (existingAssignment) {
      throw new ConflictException('Permission sudah ditambahkan ke role ini');
    }

    return this.rolePermissionRepository.save(
      this.rolePermissionRepository.create({ roleId, permissionId }),
    );
  }

  /**
   * Mencabut/menghapus suatu permission dari role tertentu.
   */
  async removePermission(
    roleId: string,
    permissionId: string,
  ): Promise<{ message: string }> {
    await this.findById(roleId);
    const assignment = await this.rolePermissionRepository.findOneBy({
      roleId,
      permissionId,
    });
    if (!assignment) {
      throw new NotFoundException('Permission tidak terdaftar pada role ini');
    }

    // Hapus baris relasi di tabel pivot role_permissions
    await this.rolePermissionRepository.delete({ roleId, permissionId });
    return { message: 'Permission berhasil dihapus dari role' };
  }
}
