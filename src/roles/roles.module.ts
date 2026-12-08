import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesService } from './roles.service.js';
import { RolesController } from './roles.controller.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';

/**
 * Modul NestJS untuk fitur pengelolaan Role (peran pengguna) beserta relasinya
 * dengan User dan Permission.
 */
@Module({
  imports: [
    // Daftarkan semua entity yang repository-nya di-inject ke dalam RolesService
    TypeOrmModule.forFeature([
      Role,
      UserRole,
      RolePermission,
      User,
      Permission,
    ]),
  ],
  providers: [RolesService],
  controllers: [RolesController],
  // Ekspor TypeOrmModule agar repository Role/UserRole dapat digunakan modul lain
  exports: [TypeOrmModule],
})
export class RolesModule {}
