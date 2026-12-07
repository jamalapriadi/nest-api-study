import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsService } from './permissions.service.js';
import { PermissionsController } from './permissions.controller.js';
import { Permission } from './entities/permission.entity.js';
import { RolePermission } from './entities/role-permission.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Permission, RolePermission])],
  providers: [PermissionsService],
  controllers: [PermissionsController],
  exports: [TypeOrmModule],
})
export class PermissionsModule {}
