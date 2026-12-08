import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../../users/users.service.js';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { PermissionsGuard } from './permissions.guard.js';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  const reflector = {
    getAllAndOverride: vi.fn(),
  };
  const usersService = {
    findUserPermissions: vi.fn(),
  };

  const createContext = (user?: { id: string }): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    guard = new PermissionsGuard(
      reflector as unknown as Reflector,
      usersService as unknown as UsersService,
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('allows access when no permissions are required', async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    await expect(guard.canActivate(createContext())).resolves.toBe(true);
  });

  it('allows access when user has matching permission name from database', async () => {
    reflector.getAllAndOverride.mockImplementation((key: string) =>
      key === PERMISSIONS_KEY ? ['book.view'] : false,
    );
    usersService.findUserPermissions.mockResolvedValue({
      id: 'user-1',
      roles: [
        {
          role: {
            permissions: [
              {
                permission: {
                  id: 'perm-1',
                  name: 'book.view',
                },
              },
            ],
          },
        },
      ],
    });

    await expect(
      guard.canActivate(createContext({ id: 'user-1' })),
    ).resolves.toBe(true);
  });

  it('allows route-level access when user has scoped .own permission (delegating record check to CASL)', async () => {
    reflector.getAllAndOverride.mockImplementation((key: string) =>
      key === PERMISSIONS_KEY ? ['book.edit'] : false,
    );
    usersService.findUserPermissions.mockResolvedValue({
      id: 'editor-1',
      roles: [
        {
          role: {
            permissions: [
              {
                permission: {
                  id: 'perm-own',
                  name: 'book.edit.own',
                },
              },
            ],
          },
        },
      ],
    });

    await expect(
      guard.canActivate(createContext({ id: 'editor-1' })),
    ).resolves.toBe(true);
  });

  it('denies access with ForbiddenException when user lacks permission', async () => {
    reflector.getAllAndOverride.mockImplementation((key: string) =>
      key === PERMISSIONS_KEY ? ['book.delete'] : false,
    );
    usersService.findUserPermissions.mockResolvedValue({
      id: 'user-1',
      roles: [
        {
          role: {
            permissions: [
              {
                permission: {
                  id: 'perm-1',
                  name: 'book.view',
                },
              },
            ],
          },
        },
      ],
    });

    await expect(
      guard.canActivate(createContext({ id: 'user-1' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows access immediately when route is marked @Public()', async () => {
    reflector.getAllAndOverride.mockImplementation((key: string) =>
      key === IS_PUBLIC_KEY ? true : undefined,
    );

    await expect(guard.canActivate(createContext())).resolves.toBe(true);
    expect(usersService.findUserPermissions).not.toHaveBeenCalled();
  });

  it('allows access when user has wildcard manage permission', async () => {
    reflector.getAllAndOverride.mockImplementation((key: string) =>
      key === PERMISSIONS_KEY ? ['order.delete'] : false,
    );
    usersService.findUserPermissions.mockResolvedValue({
      id: 'admin-1',
      roles: [
        {
          role: {
            permissions: [
              {
                permission: {
                  id: 'perm-all',
                  name: 'all.manage',
                },
              },
            ],
          },
        },
      ],
    });

    await expect(
      guard.canActivate(createContext({ id: 'admin-1' })),
    ).resolves.toBe(true);
  });
});
