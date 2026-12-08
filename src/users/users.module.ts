import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { User } from './entities/user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

/**
 * UsersModule mendaftarkan entity User, UserRole, dan Role ke TypeORM,
 * serta mengekspor UsersService agar dapat digunakan oleh AuthModule,
 * CommonModule (PermissionsGuard), dan CaslModule (CaslAbilityFactory).
 */
@Module({
  imports: [TypeOrmModule.forFeature([User, UserRole, Role])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, TypeOrmModule],
})
export class UsersModule {}
