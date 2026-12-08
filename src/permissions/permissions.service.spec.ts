import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException } from '@nestjs/common';
import { Permission } from './entities/permission.entity.js';
import { PermissionsService } from './permissions.service.js';

describe('PermissionsService', () => {
  let service: PermissionsService;
  const permissionRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    merge: vi.fn((entity, value) => ({ ...entity, ...value })),
    softDelete: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        {
          provide: getRepositoryToken(Permission),
          useValue: permissionRepository,
        },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates a permission', async () => {
    const permission = { id: 'permission-id', name: 'books:read' };
    permissionRepository.findOne.mockResolvedValue(null);
    permissionRepository.save.mockResolvedValue(permission);

    await expect(
      service.create({ name: 'books:read' }),
    ).resolves.toEqual(permission);
    expect(permissionRepository.save).toHaveBeenCalledWith({
      name: 'books:read',
      description: undefined,
      isActive: undefined,
    });
  });

  it('rejects duplicate permission names, including soft-deleted permissions', async () => {
    permissionRepository.findOne.mockResolvedValue({ id: 'permission-id' });

    await expect(service.create({ name: 'books:read' })).rejects.toThrow(
      ConflictException,
    );
    expect(permissionRepository.save).not.toHaveBeenCalled();
  });
});
