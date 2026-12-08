import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { AuthService } from './auth.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordRecoveryDto } from './dto/password-recovery.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { VerifyPasswordDto } from './dto/verify-password.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { AuthenticatedUser } from './jwt.strategy.js';

/**
 * AuthController menyediakan endpoint autentikasi pengguna:
 * - Endpoint publik (`@Public()`): register, login, refresh, forgot-password, password-recovery, verify-password
 * - Endpoint terlindungi (`@UseGuards(JwtAuthGuard)`): me (lihat profil) & logout
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /auth/register -> Mendaftarkan akun user baru
  @Public()
  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  // POST /auth/login -> Login dengan email & password, mengembalikan access_token & refresh_token
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // POST /auth/me -> Melihat identitas user yang sedang login (dari hasil JwtStrategy.validate)
  @UseGuards(JwtAuthGuard)
  @Post('me')
  @HttpCode(HttpStatus.OK)
  me(@Request() req: { user: AuthenticatedUser }) {
    return req.user;
  }

  // GET /auth/me -> Alternatif GET untuk melihat profil user yang sedang login
  @UseGuards(JwtAuthGuard)
  @Get('me')
  profile(@Request() req: { user: AuthenticatedUser }) {
    return req.user;
  }

  // POST /auth/refresh -> Menukar refresh token valid dengan access token & refresh token baru
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  // POST /auth/logout -> Mencabut refresh token di database
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  // POST /auth/forgot-password -> Meminta token reset password
  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  // PATCH /auth/password-recovery -> Mengubah password menggunakan reset token
  @Public()
  @Patch('password-recovery')
  passwordRecovery(@Body() passwordRecoveryDto: PasswordRecoveryDto) {
    return this.authService.passwordRecovery(passwordRecoveryDto);
  }

  // POST /auth/verify-password -> Memeriksa apakah password cocok dengan hash di database
  @Public()
  @Post('verify-password')
  @HttpCode(HttpStatus.OK)
  verifyPassword(@Body() verifyPasswordDto: VerifyPasswordDto) {
    return this.authService.verifyPassword(verifyPasswordDto);
  }
}
