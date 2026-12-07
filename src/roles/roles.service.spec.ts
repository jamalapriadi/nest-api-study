import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { User } from '../users/entities/user.entity.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { RolesService } from './roles.service.js';

describe('RolesService', () => {
  let service: RolesService;
  const roleRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    merge: vi.fn((entity, value) => ({ ...entity, ...value })),
    softDelete: vi.fn(),
  };
  const userRoleRepository = {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    delete: vi.fn(),
  };
  const rolePermissionRepository = {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    delete: vi.fn(),
  };
  const userRepository = { findOneBy: vi.fn() };
  const permissionRepository = { findOneBy: vi.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: getRepositoryToken(Role), useValue: roleRepository },
        { provide: getRepositoryToken(UserRole), useValue: userRoleRepository },
        {
          provide: getRepositoryToken(RolePermission),
          useValue: rolePermissionRepository,
        },
        { provide: getRepositoryToken(User), useValue: userRepository },
        {
          provide: getRepositoryToken(Permission),
          useValue: permissionRepository,
        },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects duplicate role names, including soft-deleted roles', async () => {
    roleRepository.findOne.mockResolvedValue({ id: 'existing-role' });

    await expect(service.create({ name: 'admin' })).rejects.toThrow(
      ConflictException,
    );
    expect(roleRepository.findOne).toHaveBeenCalledWith({
      where: { name: 'admin' },
      withDeleted: true,
    });
    expect(roleRepository.save).not.toHaveBeenCalled();
  });

  it('assigns a user to an existing role', async () => {
    roleRepository.findOneBy.mockResolvedValue({ id: 'role-id' });
    userRepository.findOneBy.mockResolvedValue({ id: 'user-id' });
    userRoleRepository.findOneBy.mockResolvedValue(null);
    userRoleRepository.save.mockImplementation((assignment) =>
      Promise.resolve(assignment),
    );

    await expect(service.assignUser('role-id', 'user-id')).resolves.toEqual({
      roleId: 'role-id',
      userId: 'user-id',
    });
  });

  it('does not assign a user that does not exist', async () => {
    roleRepository.findOneBy.mockResolvedValue({ id: 'role-id' });
    userRepository.findOneBy.mockResolvedValue(null);

    await expect(service.assignUser('role-id', 'missing-user')).rejects.toThrow(
      NotFoundException,
    );
    expect(userRoleRepository.save).not.toHaveBeenCalled();
  });
});
