import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { AssignPermissionDto } from './dto/assign-permission.dto.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { RolesService } from './roles.service.js';

/**
 * RolesController menyediakan endpoint untuk mengelola Role dan relasinya
 * ke User (`user_roles`) maupun Permission (`role_permissions`).
 * Hanya pengguna yang sudah login dan memiliki permission `role.manage` yang boleh mengakses.
 */
@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('role.manage')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  // GET /roles -> Melihat daftar semua role
  @Get()
  findAll() {
    return this.rolesService.findAll();
  }

  // GET /roles/:id -> Melihat detail satu role berdasarkan UUID
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.findById(id);
  }

  // POST /roles -> Membuat role baru
  @Post()
  create(@Body() role: CreateRoleDto) {
    return this.rolesService.create(role);
  }

  // PUT /roles/:id -> Memperbarui data role
  @Put(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() role: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, role);
  }

  // PATCH /roles/:id -> Memperbarui sebagian data role
  @Patch(':id')
  patch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() role: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, role);
  }

  // DELETE /roles/:id -> Menghapus role (soft delete)
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.remove(id);
  }

  // GET /roles/:id/users -> Melihat semua user yang memiliki role ini
  @Get(':id/users')
  getUsers(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.getUsers(id);
  }

  // POST /roles/:id/users/:userId -> Menambahkan user ke role ini
  @Post(':id/users/:userId')
  assignUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    return this.rolesService.assignUser(id, userId);
  }

  // DELETE /roles/:id/users/:userId -> Menghapus user dari role ini
  @Delete(':id/users/:userId')
  removeUser(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    return this.rolesService.removeUser(id, userId);
  }

  // GET /roles/:id/permissions -> Melihat semua permission yang dimiliki role ini
  @Get(':id/permissions')
  getPermissions(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.rolesService.getPermissions(id);
  }

  // POST /roles/:id/permissions -> Menambahkan permission ke role via request body `{ permissionId }`
  @Post(':id/permissions')
  assignPermissionByBody(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AssignPermissionDto,
  ) {
    return this.rolesService.assignPermission(id, dto.permissionId);
  }

  // POST /roles/:id/permissions/:permissionId -> Alternatif menambahkan permission ke role via URL param
  @Post(':id/permissions/:permissionId')
  assignPermission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('permissionId', new ParseUUIDPipe()) permissionId: string,
  ) {
    return this.rolesService.assignPermission(id, permissionId);
  }

  // DELETE /roles/:id/permissions/:permissionId -> Mencabut permission dari role
  @Delete(':id/permissions/:permissionId')
  removePermission(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('permissionId', new ParseUUIDPipe()) permissionId: string,
  ) {
    return this.rolesService.removePermission(id, permissionId);
  }
}
