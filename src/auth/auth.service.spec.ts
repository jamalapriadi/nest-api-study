import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { RefreshToken } from './entities/refresh-token.entity.js';

describe('AuthService', () => {
  let service: AuthService;

  const usersService = {
    create: vi.fn(),
    findByEmail: vi.fn(),
    findByEmailWithPassword: vi.fn(),
    findById: vi.fn(),
    updatePassword: vi.fn(),
  };

  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
  };

  const configService = {
    get: vi.fn().mockReturnValue('15m'),
  };

  const refreshTokenRepository = {
    create: vi.fn((value) => value),
    save: vi.fn(async (value) => value),
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: refreshTokenRepository,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('registers a new user and omits password in response', async () => {
    usersService.create.mockResolvedValue({
      id: 'user-1',
      nama: 'Budi',
      email: 'budi@mail.com',
    });

    const result = await service.register({
      nama: 'Budi',
      email: 'budi@mail.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(result).toEqual({
      id: 'user-1',
      nama: 'Budi',
      email: 'budi@mail.com',
    });
    expect(usersService.create).toHaveBeenCalledTimes(1);
  });

  it('rejects register when password and confirmPassword do not match', async () => {
    await expect(
      service.register({
        nama: 'Budi',
        email: 'budi@mail.com',
        password: 'password123',
        confirmPassword: 'different123',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('propagates ConflictException when email already exists', async () => {
    usersService.create.mockRejectedValue(
      new ConflictException('Email sudah digunakan'),
    );

    await expect(
      service.register({
        nama: 'Budi',
        email: 'budi@mail.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in a valid user using Argon2id and returns JWT + refresh token', async () => {
    const hash = await argon2.hash('password123', { type: argon2.argon2id });
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'user-1',
      email: 'budi@mail.com',
      password: hash,
      isActive: true,
    });

    const result = await service.login({
      email: 'budi@mail.com',
      password: 'password123',
    });

    expect(result.access_token).toBe('signed-jwt-token');
    expect(result.token_type).toBe('Bearer');
    expect(result.expires_in).toBe(900);
    expect(result.refresh_token).toBeTruthy();
    expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 'user-1' });
    expect(refreshTokenRepository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects login with wrong password', async () => {
    const hash = await argon2.hash('password123', { type: argon2.argon2id });
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'user-1',
      email: 'budi@mail.com',
      password: hash,
      isActive: true,
    });

    await expect(
      service.login({
        email: 'budi@mail.com',
        password: 'wrongpassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates refresh token on refresh and revokes on logout', async () => {
    const storedToken = {
      id: 'rt-1',
      userId: 'user-1',
      tokenHash: 'hash',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null as Date | null,
    };
    refreshTokenRepository.findOne.mockResolvedValue(storedToken);
    usersService.findById.mockResolvedValue({ id: 'user-1', isActive: true });

    const refreshed = await service.refresh('raw-refresh-token');
    expect(refreshed.access_token).toBe('signed-jwt-token');
    expect(storedToken.revokedAt).toBeInstanceOf(Date);

    const logoutRes = await service.logout('raw-refresh-token');
    expect(logoutRes).toEqual({ message: 'Logout berhasil' });
  });

  it('supports forgotPassword, passwordRecovery, and verifyPassword flow', async () => {
    const hash = await argon2.hash('password123', { type: argon2.argon2id });
    usersService.findByEmail.mockResolvedValue({
      id: 'user-1',
      email: 'budi@mail.com',
    });
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'user-1',
      email: 'budi@mail.com',
      password: hash,
    });

    const forgot = await service.forgotPassword({ email: 'budi@mail.com' });
    expect(forgot.resetToken).toBeTruthy();

    const recovered = await service.passwordRecovery({
      email: 'budi@mail.com',
      resetToken: forgot.resetToken,
      newPassword: 'newpassword123',
      confirmPassword: 'newpassword123',
    });
    expect(recovered).toEqual({ message: 'Password berhasil diubah' });
    expect(usersService.updatePassword).toHaveBeenCalledWith(
      'user-1',
      'newpassword123',
    );

    const verified = await service.verifyPassword({
      email: 'budi@mail.com',
      password: 'password123',
    });
    expect(verified.isValid).toBe(true);
  });

  it('throws NotFoundException on forgotPassword when email does not exist', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.forgotPassword({ email: 'missing@mail.com' }),
    ).rejects.toThrow(NotFoundException);
  });
});
