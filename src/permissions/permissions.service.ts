import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePermissionDto } from './dto/create-permission.dto.js';
import { UpdatePermissionDto } from './dto/update-permission.dto.js';
import { Permission } from './entities/permission.entity.js';

/**
 * Service untuk mengelola logika bisnis hak akses (Permission) dalam sistem RBAC.
 * Menangani operasi CRUD serta validasi keunikan nama permission.
 */
@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  /**
   * Mengambil seluruh daftar permission yang tersedia, diurutkan dari yang terbaru.
   */
  findAll(): Promise<Permission[]> {
    return this.permissionRepository.find({ order: { createdAt: 'DESC' } });
  }

  /**
   * Mencari satu permission berdasarkan ID.
   * Melempar NotFoundException jika permission tidak ditemukan.
   */
  async findById(id: string): Promise<Permission> {
    const permission = await this.permissionRepository.findOneBy({ id });
    if (!permission) {
      throw new NotFoundException(`Permission ${id} tidak ditemukan`);
    }

    return permission;
  }

  /**
   * Membuat permission baru setelah memastikan namanya belum digunakan.
   */
  async create(dto: CreatePermissionDto): Promise<Permission> {
    // Cek duplikasi nama, termasuk data yang sudah di-soft-delete agar constraint unique tetap terjaga
    const existingPermission = await this.permissionRepository.findOne({
      where: { name: dto.name },
      withDeleted: true,
    });
    if (existingPermission) {
      throw new ConflictException(`Permission ${dto.name} sudah ada`);
    }

    // Buat instance entity dari DTO lalu simpan ke database
    return this.permissionRepository.save(
      this.permissionRepository.create({
        name: dto.name,
        description: dto.description,
        isActive: dto.isActive,
      }),
    );
  }

  /**
   * Memperbarui data permission berdasarkan ID.
   * Jika nama diubah, akan dicek terlebih dahulu agar tidak bentrok dengan permission lain.
   */
  async update(id: string, dto: UpdatePermissionDto): Promise<Permission> {
    const permission = await this.findById(id);

    // Validasi keunikan hanya jika nama baru dikirim dan berbeda dari nama saat ini
    if (dto.name && dto.name !== permission.name) {
      const existingPermission = await this.permissionRepository.findOne({
        where: { name: dto.name },
        withDeleted: true,
      });
      if (existingPermission) {
        throw new ConflictException(`Permission ${dto.name} sudah ada`);
      }
    }

    // Gabungkan perubahan dari DTO ke entity yang ada lalu simpan
    return this.permissionRepository.save(
      this.permissionRepository.merge(permission, dto),
    );
  }

  /**
   * Menghapus permission secara soft-delete (mengisi kolom deleted_at tanpa menghapus baris di DB).
   */
  async remove(
    id: string,
  ): Promise<{ message: string; deletedId: string }> {
    // Pastikan permission ada sebelum dihapus
    await this.findById(id);
    await this.permissionRepository.softDelete(id);

    return {
      message: `Permission ${id} berhasil dihapus`,
      deletedId: id,
    };
  }
}
