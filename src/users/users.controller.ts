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
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';

/**
 * UsersController menyediakan endpoint CRUD pengguna serta pengelolaan role user.
 * Seluruh endpoint di controller ini dilindungi oleh:
 * 1. JwtAuthGuard -> memastikan client mengirim JWT yang valid (401 jika tidak).
 * 2. PermissionsGuard + @RequirePermissions -> memastikan user punya permission `user.manage` (403 jika tidak).
 */
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('user.manage')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /users -> Mengambil daftar semua pengguna
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  // GET /users/:id -> Mengambil detail satu pengguna berdasarkan UUID
  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.findById(id);
  }

  // POST /users -> Membuat akun pengguna baru (oleh admin)
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  // PATCH /users/:id -> Memperbarui sebagian data pengguna
  @Patch(':id')
  patch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(id, dto);
  }

  // PUT /users/:id -> Memperbarui data pengguna
  @Put(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(id, dto);
  }

  // DELETE /users/:id -> Menghapus pengguna (soft delete)
  @Delete(':id')
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.remove(id);
  }

  // GET /users/:id/roles -> Melihat daftar role yang dimiliki user tertentu
  @Get(':id/roles')
  getRoles(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.usersService.getRoles(id);
  }

  // POST /users/:id/roles -> Memberikan role ke user (body: { roleId })
  @Post(':id/roles')
  assignRole(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AssignRoleDto,
  ) {
    return this.usersService.assignRole(id, dto.roleId);
  }

  // DELETE /users/:id/roles/:roleId -> Mencabut role tertentu dari user
  @Delete(':id/roles/:roleId')
  removeRole(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('roleId', new ParseUUIDPipe()) roleId: string,
  ) {
    return this.usersService.removeRole(id, roleId);
  }
}
