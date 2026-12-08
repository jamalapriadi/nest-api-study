import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { JwtStrategy } from './jwt.strategy.js';

/**
 * AuthModule mengonfigurasi autentikasi berbasis Passport + JWT:
 * - PassportModule: mendaftarkan strategi default `'jwt'`
 * - JwtModule.registerAsync: membaca `JWT_SECRET` dan `JWT_EXPIRES_IN` dari `.env` melalui ConfigService
 * - Mengekspor AuthService dan JwtAuthGuard agar bisa dipakai di modul lain
 */
@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([RefreshToken]),
    PassportModule.register({
      defaultStrategy: 'jwt',
    }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // getOrThrow memastikan aplikasi gagal start jika JWT_SECRET belum diset di .env
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          // Durasi access token sebaiknya pendek (default 15 menit)
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ??
            '15m') as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
