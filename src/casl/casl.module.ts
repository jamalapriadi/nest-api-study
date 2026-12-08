import { Global, Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { PoliciesGuard } from './policies.guard.js';

/**
 * CaslModule menyediakan CaslAbilityFactory dan PoliciesGuard secara global (`@Global()`),
 * sehingga service seperti BooksService dapat langsung meng-inject CaslAbilityFactory
 * untuk pemeriksaan ABAC pada level record.
 */
@Global()
@Module({
  imports: [UsersModule],
  providers: [CaslAbilityFactory, PoliciesGuard],
  exports: [CaslAbilityFactory, PoliciesGuard],
})
export class CaslModule {}
