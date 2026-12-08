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
import { CreatePermissionDto } from './dto/create-permission.dto.js';
import { UpdatePermissionDto } from './dto/update-permission.dto.js';
import { PermissionsService } from './permissions.service.js';

/**
 * PermissionsController menyediakan endpoint CRUD untuk tabel `permissions`
 * (menggunakan kolom: id, name, description, isActive).
 * Hanya pengguna dengan JWT valid dan permission `permission.manage` yang dapat mengakses.
 */
@Controller('permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('permission.manage')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  // GET /permissions -> Melihat daftar semua permission
  @Get()
  findAll() {
    return this.permissionsService.findAll();
  }

  // GET /permissions/:id -> Melihat detail satu permission berdasarkan UUID
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.permissionsService.findById(id);
  }

  // POST /permissions -> Membuat permission baru (contoh name: 'create:Book', 'update:Book:own')
  @Post()
  create(@Body() permission: CreatePermissionDto) {
    return this.permissionsService.create(permission);
  }

  // PUT /permissions/:id -> Memperbarui data permission
  @Put(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() permission: UpdatePermissionDto,
  ) {
    return this.permissionsService.update(id, permission);
  }

  // PATCH /permissions/:id -> Memperbarui sebagian data permission
  @Patch(':id')
  patch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() permission: UpdatePermissionDto,
  ) {
    return this.permissionsService.update(id, permission);
  }

  // DELETE /permissions/:id -> Menghapus permission (soft delete)
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.permissionsService.remove(id);
  }
}
