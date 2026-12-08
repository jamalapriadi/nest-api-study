import { Global, Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { PermissionsGuard } from './guards/permissions.guard.js';

/**
 * CommonModule menyediakan guard bersama (PermissionsGuard) secara global (`@Global()`),
 * sehingga controller di modul mana pun dapat memakai `@UseGuards(JwtAuthGuard, PermissionsGuard)`
 * tanpa harus mengimpor CommonModule secara berulang.
 */
@Global()
@Module({
  imports: [UsersModule],
  providers: [PermissionsGuard],
  exports: [PermissionsGuard, UsersModule],
})
export class CommonModule {}
