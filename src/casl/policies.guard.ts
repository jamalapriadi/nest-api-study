import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../auth/jwt.strategy.js';
import { type AppAbility, CaslAbilityFactory } from './casl-ability.factory.js';

// Tipe fungsi callback untuk mengevaluasi aturan CASL pada sebuah endpoint
export type PolicyHandlerCallback = (ability: AppAbility) => boolean;

export const CHECK_POLICIES_KEY = 'check_policies';

/**
 * Decorator `@CheckPolicies(...)` untuk menerapkan pemeriksaan CASL di level controller/route.
 * Contoh: `@CheckPolicies((ability) => ability.can('read', 'Book'))`
 * Catatan: untuk pemeriksaan kepemilikan record spesifik (ABAC), lakukan juga pengecekan di Service.
 */
export const CheckPolicies = (...handlers: PolicyHandlerCallback[]) =>
  SetMetadata(CHECK_POLICIES_KEY, handlers);

/**
 * PoliciesGuard menjalankan seluruh callback dari `@CheckPolicies(...)`
 * menggunakan Ability milik user yang sedang login.
 */
@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policyHandlers =
      this.reflector.getAllAndOverride<PolicyHandlerCallback[]>(
        CHECK_POLICIES_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    if (!policyHandlers.length) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const currentUser = request.user;

    if (!currentUser?.id) {
      throw new ForbiddenException('User tidak ditemukan');
    }

    // Bangun ability CASL untuk user yang sedang login, lalu evaluasi semua policy handler
    const ability = await this.caslAbilityFactory.createForUser(currentUser.id);
    const isAllowed = policyHandlers.every((handler) => handler(ability));

    if (!isAllowed) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk mengakses resource ini',
      );
    }

    return true;
  }
}
