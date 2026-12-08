import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Role } from '../roles/entities/role.entity.js';
import { UserRole } from '../roles/entities/user-role.entity.js';
import { User } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  const userRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn((data) => ({ id: 'user-1', ...data })),
    save: vi.fn(async (data) => data),
    merge: vi.fn((entity, data) => ({ ...entity, ...data })),
    update: vi.fn(),
    softDelete: vi.fn(),
    createQueryBuilder: vi.fn(),
  };

  const userRoleRepository = {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((data) => data),
    save: vi.fn(async (data) => data),
    delete: vi.fn(),
  };

  const roleRepository = {
    findOneBy: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(UserRole), useValue: userRoleRepository },
        { provide: getRepositoryToken(Role), useValue: roleRepository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates a user with Argon2id hashed password and omits password in return value', async () => {
    userRepository.findOne.mockResolvedValue(null);

    const result = await service.create({
      nama: 'Budi',
      email: 'budi@mail.com',
      password: 'password123',
    });

    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('role');
    expect(result.email).toBe('budi@mail.com');

    const savedArg = userRepository.save.mock.calls[0][0] as User;
    expect(savedArg).not.toHaveProperty('role');
    expect(savedArg.password).toMatch(/^\$argon2id\$/);
    await expect(
      argon2.verify(savedArg.password, 'password123'),
    ).resolves.toBe(true);
  });

  it('throws ConflictException when email already exists', async () => {
    userRepository.findOne.mockResolvedValue({ id: 'existing' });

    await expect(
      service.create({
        nama: 'Budi',
        email: 'budi@mail.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when user is not found by id', async () => {
    userRepository.findOne.mockResolvedValue(null);

    await expect(service.findById('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('assigns a role to a user', async () => {
    userRepository.findOne.mockResolvedValue({ id: 'user-1' });
    roleRepository.findOneBy.mockResolvedValue({ id: 'role-1', name: 'editor' });
    userRoleRepository.findOneBy.mockResolvedValue(null);

    const relation = await service.assignRole('user-1', 'role-1');
    expect(relation).toEqual({ userId: 'user-1', roleId: 'role-1' });
    expect(userRoleRepository.save).toHaveBeenCalledTimes(1);
  });

  it('automatically assigns default user role on create when role exists', async () => {
    userRepository.findOne.mockResolvedValue(null);
    roleRepository.findOneBy.mockResolvedValue({
      id: 'role-user',
      name: 'user',
      isActive: true,
    });
    userRoleRepository.findOneBy.mockResolvedValue(null);

    await service.create({
      nama: 'Siti',
      email: 'siti@mail.com',
      password: 'password123',
    });

    expect(roleRepository.findOneBy).toHaveBeenCalledWith({
      name: 'user',
      isActive: true,
    });
    expect(userRoleRepository.save).toHaveBeenCalledWith({
      userId: 'user-1',
      roleId: 'role-user',
    });
  });
});
