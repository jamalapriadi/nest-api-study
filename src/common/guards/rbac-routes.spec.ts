import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { AppController } from '../../app.controller.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { AuthorController } from '../../author/author.controller.js';
import { BooksController } from '../../books/books.controller.js';
import { CategoriesController } from '../../categories/categories.controller.js';
import { CustomerAddressesController } from '../../customers/customer-addresses.controller.js';
import { CustomersController } from '../../customers/customers.controller.js';
import { OrdersController } from '../../orders/orders.controller.js';
import { PaymentsController } from '../../payments/payments.controller.js';
import { PermissionsController } from '../../permissions/permissions.controller.js';
import { PublishersController } from '../../publishers/publishers.controller.js';
import { RolesController } from '../../roles/roles.controller.js';
import { ShipmentsController } from '../../shipments/shipments.controller.js';
import { UsersController } from '../../users/users.controller.js';
import {
  ROLE_PERMISSION_MAP,
  SEED_PERMISSIONS,
} from '../constants/rbac.constants.js';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { PermissionsGuard } from './permissions.guard.js';

describe('RBAC Route Protection & Seed Consistency', () => {
  const protectedControllers = [
    BooksController,
    AuthorController,
    CategoriesController,
    PublishersController,
    CustomersController,
    CustomerAddressesController,
    OrdersController,
    PaymentsController,
    ShipmentsController,
    UsersController,
    RolesController,
    PermissionsController,
  ];

  it('attaches JwtAuthGuard and PermissionsGuard to all domain controllers', () => {
    for (const ControllerClass of protectedControllers) {
      const guards =
        (Reflect.getMetadata(GUARDS_METADATA, ControllerClass) as unknown[]) ??
        [];
      expect(guards).toContain(JwtAuthGuard);
      expect(guards).toContain(PermissionsGuard);
    }
  });

  it('marks public catalog GET routes and health check with @Public()', () => {
    const publicHandlers: Array<[new (...args: never[]) => unknown, string]> = [
      [AppController, 'getHello'],
      [BooksController, 'findAll'],
      [BooksController, 'findOne'],
      [AuthorController, 'findAll'],
      [AuthorController, 'findOne'],
      [CategoriesController, 'findAll'],
      [CategoriesController, 'findOne'],
      [PublishersController, 'findAll'],
      [PublishersController, 'findOne'],
    ];

    for (const [ControllerClass, methodName] of publicHandlers) {
      const handler = (ControllerClass.prototype as Record<string, unknown>)[
        methodName
      ];
      const isPublic = Reflect.getMetadata(IS_PUBLIC_KEY, handler as object);
      expect(isPublic).toBe(true);
    }
  });

  it('ensures every @RequirePermissions decorator maps to a seeded permission and admin role', () => {
    const seedPermissionNames = new Set(SEED_PERMISSIONS.map((p) => p.name));
    const adminPermissions = new Set(ROLE_PERMISSION_MAP.admin);

    const expectedRoutes: Array<
      [new (...args: never[]) => unknown, string, string]
    > = [
      [BooksController, 'create', 'book.create'],
      [BooksController, 'update', 'book.edit'],
      [BooksController, 'patch', 'book.edit'],
      [BooksController, 'remove', 'book.delete'],
      [AuthorController, 'create', 'author.create'],
      [AuthorController, 'update', 'author.edit'],
      [AuthorController, 'remove', 'author.delete'],
      [CategoriesController, 'create', 'category.create'],
      [CategoriesController, 'update', 'category.edit'],
      [CategoriesController, 'remove', 'category.delete'],
      [PublishersController, 'create', 'publisher.create'],
      [PublishersController, 'update', 'publisher.edit'],
      [PublishersController, 'remove', 'publisher.delete'],
      [CustomersController, 'findAll', 'customer.view'],
      [CustomersController, 'findOne', 'customer.view'],
      [CustomersController, 'create', 'customer.create'],
      [CustomersController, 'update', 'customer.edit'],
      [CustomersController, 'remove', 'customer.delete'],
      [CustomerAddressesController, 'findAll', 'customer_address.view'],
      [CustomerAddressesController, 'findOne', 'customer_address.view'],
      [CustomerAddressesController, 'create', 'customer_address.create'],
      [CustomerAddressesController, 'update', 'customer_address.edit'],
      [CustomerAddressesController, 'remove', 'customer_address.delete'],
      [OrdersController, 'findAll', 'order.view'],
      [OrdersController, 'findOne', 'order.view'],
      [OrdersController, 'create', 'order.create'],
      [OrdersController, 'update', 'order.edit'],
      [OrdersController, 'remove', 'order.delete'],
      [PaymentsController, 'findAll', 'payment.view'],
      [PaymentsController, 'findOne', 'payment.view'],
      [PaymentsController, 'create', 'payment.create'],
      [PaymentsController, 'update', 'payment.edit'],
      [PaymentsController, 'remove', 'payment.delete'],
      [ShipmentsController, 'findAll', 'shipment.view'],
      [ShipmentsController, 'findOne', 'shipment.view'],
      [ShipmentsController, 'create', 'shipment.create'],
      [ShipmentsController, 'update', 'shipment.edit'],
      [ShipmentsController, 'remove', 'shipment.delete'],
    ];

    for (const [ControllerClass, methodName, expectedPerm] of expectedRoutes) {
      const handler = (ControllerClass.prototype as Record<string, unknown>)[
        methodName
      ];
      const perms = Reflect.getMetadata(
        PERMISSIONS_KEY,
        handler as object,
      ) as string[];
      expect(perms).toBeDefined();
      expect(perms).toContain(expectedPerm);
      expect(seedPermissionNames.has(expectedPerm)).toBe(true);
      expect(adminPermissions.has(expectedPerm)).toBe(true);
    }

    // Class-level *.manage permissions
    const classLevelControllers: Array<
      [new (...args: never[]) => unknown, string]
    > = [
      [UsersController, 'user.manage'],
      [RolesController, 'role.manage'],
      [PermissionsController, 'permission.manage'],
    ];

    for (const [ControllerClass, expectedPerm] of classLevelControllers) {
      const perms = Reflect.getMetadata(
        PERMISSIONS_KEY,
        ControllerClass,
      ) as string[];
      expect(perms).toContain(expectedPerm);
      expect(seedPermissionNames.has(expectedPerm)).toBe(true);
      expect(adminPermissions.has(expectedPerm)).toBe(true);
    }
  });
});
