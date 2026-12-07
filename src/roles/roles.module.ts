import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesService } from './roles.service.js';
import { RolesController } from './roles.controller.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';

@Module({
  imports: [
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
  exports: [TypeOrmModule],
})
export class RolesModule {}
