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

  findAll(): Promise<Role[]> {
    return this.roleRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findById(id: string): Promise<Role> {
    const role = await this.roleRepository.findOneBy({ id });
    if (!role) {
      throw new NotFoundException(`Role ${id} tidak ditemukan`);
    }

    return role;
  }

  async create(dto: CreateRoleDto): Promise<Role> {
    const existingRole = await this.roleRepository.findOne({
      where: { name: dto.name },
      withDeleted: true,
    });
    if (existingRole) {
      throw new ConflictException(`Role ${dto.name} sudah ada`);
    }

    return this.roleRepository.save(this.roleRepository.create(dto));
  }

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

    return this.roleRepository.save(this.roleRepository.merge(role, dto));
  }

  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    await this.findById(id);
    await this.roleRepository.softDelete(id);

    return { message: `Role ${id} berhasil dihapus`, deletedId: id };
  }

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

  async assignUser(roleId: string, userId: string): Promise<UserRole> {
    await this.findById(roleId);
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`User ${userId} tidak ditemukan`);
    }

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

    await this.userRoleRepository.delete({ roleId, userId });
    return { message: 'User berhasil dihapus dari role' };
  }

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

  async assignPermission(
    roleId: string,
    permissionId: string,
  ): Promise<RolePermission> {
    await this.findById(roleId);
    const permission = await this.permissionRepository.findOneBy({
      id: permissionId,
    });
    if (!permission) {
      throw new NotFoundException(
        `Permission ${permissionId} tidak ditemukan`,
      );
    }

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

    await this.rolePermissionRepository.delete({ roleId, permissionId });
    return { message: 'Permission berhasil dihapus dari role' };
  }
}
