import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsService } from './permissions.service.js';
import { PermissionsController } from './permissions.controller.js';
import { Permission } from './entities/permission.entity.js';
import { RolePermission } from './entities/role-permission.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan hak akses (Permissions).
 * Mendaftarkan entity Permission & RolePermission, controller, dan service terkait.
 */
@Module({
  // Daftarkan repository TypeORM untuk entity Permission dan tabel pivot RolePermission
  imports: [TypeOrmModule.forFeature([Permission, RolePermission])],
  providers: [PermissionsService],
  controllers: [PermissionsController],
  // Ekspor PermissionsService dan TypeOrmModule agar dapat digunakan oleh modul lain
  exports: [PermissionsService, TypeOrmModule],
})
export class PermissionsModule {}
