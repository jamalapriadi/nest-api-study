import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service.js';

// Struktur minimal payload JWT: hanya menyimpan `sub` (ID user)
// Permission TIDAK disimpan di JWT agar perubahan hak akses langsung berlaku dari database
export interface JwtPayload {
  sub: string;
}

// Struktur objek `req.user` yang tersedia di controller setelah JWT lolos verifikasi
export interface AuthenticatedUser {
  id: string;
  nama: string;
  email: string;
}

/**
 * JwtStrategy bertugas memverifikasi token JWT yang dikirim melalui header:
 * `Authorization: Bearer <ACCESS_TOKEN>`.
 * Jika signature dan masa berlaku valid, method `validate()` dipanggil secara otomatis oleh Passport.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      // Ambil token dari header Authorization dengan skema Bearer
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // Tolak token yang sudah melewati masa berlaku (exp)
      ignoreExpiration: false,
      // Secret key dari environment (.env) untuk memverifikasi signature JWT
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /**
   * Dipanggil oleh Passport setelah signature JWT terbukti valid.
   * Mengambil ulang data user dari database untuk memastikan akun masih aktif.
   * Nilai kembalian method ini otomatis dimasukkan ke `request.user`.
   */
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(payload.sub);

    // Jika akun dinonaktifkan oleh admin, tolak request meskipun JWT belum kedaluwarsa
    if (!user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    return {
      id: user.id,
      nama: user.nama,
      email: user.email,
    };
  }
}
