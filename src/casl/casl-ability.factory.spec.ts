import { subject } from '@casl/ability';
import { UsersService } from '../users/users.service.js';
import { CaslAbilityFactory } from './casl-ability.factory.js';

describe('CaslAbilityFactory', () => {
  let factory: CaslAbilityFactory;
  const usersService = {
    findUserPermissions: vi.fn(),
  };

  beforeEach(() => {
    factory = new CaslAbilityFactory(usersService as unknown as UsersService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('enforces ABAC ownership condition for book.edit.own permission', async () => {
    usersService.findUserPermissions.mockResolvedValue({
      id: 'budi-id',
      roles: [
        {
          role: {
            permissions: [
              {
                permission: {
                  id: 'perm-1',
                  name: 'book.edit.own',
                },
              },
            ],
          },
        },
      ],
    });

    const ability = await factory.createForUser('budi-id');

    expect(
      ability.can('edit', subject('book', { id: 'book-1', authorId: 'budi-id' })),
    ).toBe(true);
    expect(
      ability.can('edit', subject('book', { id: 'book-2', authorId: 'andi-id' })),
    ).toBe(false);
  });
});
