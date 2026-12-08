import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator.js';

/**
 * JwtAuthGuard melindungi endpoint agar hanya dapat diakses oleh user yang sudah login (punya JWT valid).
 * Guard ini memicu JwtStrategy secara otomatis.
 * Jika endpoint diberi decorator `@Public()`, pemeriksaan JWT akan dilewati.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // Cek apakah handler (method) atau controller diberi decorator @Public()
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Jika endpoint bersifat publik (misalnya /auth/login atau /auth/register), izinkan langsung
    if (isPublic) {
      return true;
    }

    // Jika bukan publik, jalankan validasi JWT bawaan Passport
    return super.canActivate(context);
  }
}
