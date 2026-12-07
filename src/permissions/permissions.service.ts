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

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  findAll(): Promise<Permission[]> {
    return this.permissionRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findById(id: string): Promise<Permission> {
    const permission = await this.permissionRepository.findOneBy({ id });
    if (!permission) {
      throw new NotFoundException(`Permission ${id} tidak ditemukan`);
    }

    return permission;
  }

  async create(dto: CreatePermissionDto): Promise<Permission> {
    const existingPermission = await this.permissionRepository.findOne({
      where: { name: dto.name },
      withDeleted: true,
    });
    if (existingPermission) {
      throw new ConflictException(`Permission ${dto.name} sudah ada`);
    }

    return this.permissionRepository.save(
      this.permissionRepository.create(dto),
    );
  }

  async update(id: string, dto: UpdatePermissionDto): Promise<Permission> {
    const permission = await this.findById(id);

    if (dto.name && dto.name !== permission.name) {
      const existingPermission = await this.permissionRepository.findOne({
        where: { name: dto.name },
        withDeleted: true,
      });
      if (existingPermission) {
        throw new ConflictException(`Permission ${dto.name} sudah ada`);
      }
    }

    return this.permissionRepository.save(
      this.permissionRepository.merge(permission, dto),
    );
  }

  async remove(
    id: string,
  ): Promise<{ message: string; deletedId: string }> {
    await this.findById(id);
    await this.permissionRepository.softDelete(id);

    return {
      message: `Permission ${id} berhasil dihapus`,
      deletedId: id,
    };
  }
}
