import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { UsersService } from '../users/users.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordRecoveryDto } from './dto/password-recovery.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { VerifyPasswordDto } from './dto/verify-password.dto.js';
import { RefreshToken } from './entities/refresh-token.entity.js';

interface ResetTokenEntry {
  tokenHash: string;
  expiresAt: Date;
}

// Masa berlaku refresh token: 7 hari (dalam milidetik)
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * AuthService menangani seluruh alur autentikasi:
 * - Registrasi akun publik (tanpa hak memilih role admin)
 * - Login dengan verifikasi password Argon2id & penerbitan JWT + Refresh Token
 * - Rotasi Refresh Token (`refresh`) & pencabutan sesi (`logout`)
 * - Lupa password (`forgotPassword`), pemulihan password (`passwordRecovery`), dan verifikasi password
 */
@Injectable()
export class AuthService {
  // Penyimpanan sementara token reset password di memori (untuk produksi gunakan database/Redis)
  private readonly resetTokens = new Map<string, ResetTokenEntry>();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  /**
   * Mendaftarkan pengguna baru melalui endpoint publik.
   * Keamanan: user publik TIDAK diperbolehkan menentukan role admin sendiri.
   * Password otomatis di-hash menggunakan Argon2id di dalam UsersService.create().
   */
  async register(registerDto: RegisterDto): Promise<{
    id: string;
    nama: string;
    email: string;
  }> {
    if (
      registerDto.confirmPassword !== undefined &&
      registerDto.password !== registerDto.confirmPassword
    ) {
      throw new BadRequestException(
        'Password dan konfirmasi password tidak sama',
      );
    }

    const user = await this.usersService.create({
      nama: registerDto.nama,
      email: registerDto.email,
      password: registerDto.password,
      phone: registerDto.phone,
      alamat: registerDto.alamat,
      foto: registerDto.foto,
    });

    // Kembalikan hanya data aman tanpa password hash
    return {
      id: user.id,
      nama: user.nama,
      email: user.email,
    };
  }

  /**
   * Memproses login pengguna:
   * 1. Cari user berdasarkan email beserta password hash-nya.
   * 2. Pastikan user ada dan berstatus aktif (`isActive = true`).
   * 3. Verifikasi kecocokan password input terhadap hash Argon2id di database.
   * 4. Jika cocok, terbitkan JWT access token dan refresh token.
   */
  async login(loginDto: LoginDto): Promise<{
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token: string;
  }> {
    const user = await this.usersService.findByEmailWithPassword(
      loginDto.email,
    );

    // Pesan error dibuat generik agar penyerang tidak bisa menebak apakah email terdaftar atau tidak
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Email atau password tidak valid');
    }

    // Verifikasi satu arah menggunakan Argon2 (bukan decrypt)
    const isValid = await argon2.verify(user.password, loginDto.password);
    if (!isValid) {
      throw new UnauthorizedException('Email atau password tidak valid');
    }

    return this.issueTokens(user.id);
  }

  /**
   * Memperbarui access token yang sudah kedaluwarsa menggunakan refresh token.
   * Menerapkan "token rotation": refresh token lama langsung dicabut (`revokedAt`)
   * lalu diterbitkan pasangan access token + refresh token yang baru.
   */
  async refresh(refreshToken: string): Promise<{
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token: string;
  }> {
    const tokenHash = this.hashToken(refreshToken);

    // Cari refresh token yang hash-nya cocok dan belum pernah dicabut
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { tokenHash, revokedAt: IsNull() },
    });

    if (!storedToken || storedToken.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException(
        'Refresh token tidak valid atau sudah kedaluwarsa',
      );
    }

    // Pastikan pemilik token masih berstatus aktif
    const user = await this.usersService.findById(storedToken.userId);
    if (!user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    // Cabut refresh token lama agar tidak bisa dipakai ulang
    storedToken.revokedAt = new Date();
    await this.refreshTokenRepository.save(storedToken);

    return this.issueTokens(user.id);
  }

  /**
   * Logout pengguna dengan mencabut refresh token di database (mengisi `revokedAt`).
   * Dengan ini refresh token tidak lagi dapat digunakan untuk meminta access token baru.
   */
  async logout(refreshToken: string): Promise<{ message: string }> {
    const tokenHash = this.hashToken(refreshToken);
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { tokenHash, revokedAt: IsNull() },
    });

    if (storedToken) {
      storedToken.revokedAt = new Date();
      await this.refreshTokenRepository.save(storedToken);
    }

    return { message: 'Logout berhasil' };
  }

  /**
   * Membuat token reset password acak (berlaku 15 menit) untuk fitur lupa password.
   * Hanya hash SHA-256 dari token yang disimpan di server.
   */
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{
    message: string;
    resetToken: string;
    expiresAt: Date;
  }> {
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);

    if (!user) {
      throw new NotFoundException(
        `User dengan email ${forgotPasswordDto.email} tidak ditemukan`,
      );
    }

    const resetToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    this.resetTokens.set(user.email, {
      tokenHash: this.hashToken(resetToken),
      expiresAt,
    });

    return {
      message: 'Token reset password berhasil dibuat',
      resetToken,
      expiresAt,
    };
  }

  /**
   * Mengubah password user menggunakan reset token yang valid.
   * Perbandingan hash menggunakan `timingSafeEqual` untuk mencegah timing attack.
   */
  async passwordRecovery(
    passwordRecoveryDto: PasswordRecoveryDto,
  ): Promise<{ message: string }> {
    if (
      passwordRecoveryDto.newPassword !== passwordRecoveryDto.confirmPassword
    ) {
      throw new BadRequestException(
        'Password baru dan konfirmasi password tidak sama',
      );
    }

    const tokenEntry = this.resetTokens.get(passwordRecoveryDto.email);
    if (!tokenEntry || tokenEntry.expiresAt.getTime() < Date.now()) {
      this.resetTokens.delete(passwordRecoveryDto.email);
      throw new BadRequestException(
        'Token reset password tidak valid atau sudah kedaluwarsa',
      );
    }

    const incomingHash = Buffer.from(
      this.hashToken(passwordRecoveryDto.resetToken),
      'hex',
    );
    const storedHash = Buffer.from(tokenEntry.tokenHash, 'hex');

    if (
      incomingHash.length !== storedHash.length ||
      !timingSafeEqual(incomingHash, storedHash)
    ) {
      throw new BadRequestException(
        'Token reset password tidak valid atau sudah kedaluwarsa',
      );
    }

    const user = await this.usersService.findByEmail(passwordRecoveryDto.email);
    if (!user) {
      throw new NotFoundException(
        `User dengan email ${passwordRecoveryDto.email} tidak ditemukan`,
      );
    }

    // Simpan password baru dalam bentuk hash Argon2id
    await this.usersService.updatePassword(
      user.id,
      passwordRecoveryDto.newPassword,
    );

    // Hapus reset token setelah berhasil dipakai (sekali pakai)
    this.resetTokens.delete(passwordRecoveryDto.email);

    return {
      message: 'Password berhasil diubah',
    };
  }

  /**
   * Memverifikasi apakah password input cocok dengan hash Argon2id milik user di database.
   */
  async verifyPassword(verifyPasswordDto: VerifyPasswordDto): Promise<{
    message: string;
    isValid: boolean;
  }> {
    const user = await this.usersService.findByEmailWithPassword(
      verifyPasswordDto.email,
    );

    if (!user) {
      throw new NotFoundException(
        `User dengan email ${verifyPasswordDto.email} tidak ditemukan`,
      );
    }

    const isValid = await argon2.verify(
      user.password,
      verifyPasswordDto.password,
    );

    return {
      message: isValid ? 'Password sesuai' : 'Password tidak sesuai',
      isValid,
    };
  }

  /**
   * Helper internal untuk membuat:
   * 1. JWT access token dengan payload minimal `{ sub: userId }`
   * 2. Refresh token acak (48 byte) yang hash-nya disimpan ke tabel `refresh_tokens`
   */
  private async issueTokens(userId: string): Promise<{
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token: string;
  }> {
    // Payload minimal: hanya simpan ID user (`sub`), jangan masukkan data sensitif atau daftar permission
    const payload = { sub: userId };
    const accessToken = await this.jwtService.signAsync(payload);

    // Buat refresh token acak dan simpan hash-nya di database
    const rawRefreshToken = randomBytes(48).toString('hex');
    const tokenEntity = this.refreshTokenRepository.create({
      userId,
      tokenHash: this.hashToken(rawRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      revokedAt: null,
    });
    await this.refreshTokenRepository.save(tokenEntity);

    const expiresInSeconds = this.parseExpiresInSeconds(
      this.configService.get<string>('JWT_EXPIRES_IN') ?? '15m',
    );

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: expiresInSeconds,
      refresh_token: rawRefreshToken,
    };
  }

  // Menghasilkan hash SHA-256 untuk menyimpan token secara aman
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  // Mengonversi format durasi seperti '15m', '1h', '7d' menjadi detik untuk field `expires_in`
  private parseExpiresInSeconds(value: string): number {
    const match = /^(\d+)([smhd]?)$/.exec(value.trim());
    if (!match) {
      return 900; // Default 15 menit (900 detik)
    }
    const amount = Number(match[1]);
    switch (match[2]) {
      case 's':
        return amount;
      case 'm':
        return amount * 60;
      case 'h':
        return amount * 3600;
      case 'd':
        return amount * 86400;
      default:
        return amount;
    }
  }
}
