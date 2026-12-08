import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

describe('OrdersController', () => {
  let app: INestApplication;
  const ordersService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const customerId = '11111111-1111-4111-8111-111111111111';
  const bookId = '22222222-2222-4222-8222-222222222222';

  const samplePayload = {
    customerId,
    orderNumber: 'ORDER-001',
    shippingRecipientName: 'Budi Santoso',
    shippingPhone: '081234567890',
    shippingAddress: 'Jl. Merdeka No. 1',
    shippingCity: 'Tegal',
    shippingPostalCode: '52111',
    items: [{ bookId, quantity: 2 }],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [{ provide: OrdersService, useValue: ordersService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('returns all orders', async () => {
    const orders = [{ id: 'order-id', ...samplePayload }];
    ordersService.findAll.mockResolvedValue(orders);

    await request(app.getHttpServer())
      .get('/orders')
      .expect(200)
      .expect(orders);

    expect(ordersService.findAll).toHaveBeenCalledTimes(1);
  });

  it('returns an order by id', async () => {
    const order = { id: 'order-id', ...samplePayload };
    ordersService.findById.mockResolvedValue(order);

    await request(app.getHttpServer())
      .get('/orders/order-id')
      .expect(200)
      .expect(order);

    expect(ordersService.findById).toHaveBeenCalledWith('order-id');
  });

  it('creates a new order with items', async () => {
    const order = { id: 'order-id', totalAmount: 100000, ...samplePayload };
    ordersService.create.mockResolvedValue(order);

    await request(app.getHttpServer())
      .post('/orders')
      .send(samplePayload)
      .expect(201)
      .expect(order);

    expect(ordersService.create).toHaveBeenCalledWith(samplePayload);
  });

  it('rejects create when items is empty or invalid', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .send({ ...samplePayload, items: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/orders')
      .send({ ...samplePayload, items: [{ bookId, quantity: 0 }] })
      .expect(400);

    expect(ordersService.create).not.toHaveBeenCalled();
  });

  it('updates an order by id', async () => {
    const updatedPayload = {
      ...samplePayload,
      shippingCity: 'Semarang',
      items: [{ bookId, quantity: 3 }],
    };
    const updated = { id: 'order-id', ...updatedPayload };
    ordersService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/orders/order-id')
      .send(updatedPayload)
      .expect(200)
      .expect(updated);

    expect(ordersService.update).toHaveBeenCalledWith(
      'order-id',
      updatedPayload,
    );
  });

  it('removes an order by id', async () => {
    const result = {
      message: 'Order order-id berhasil dihapus',
      deletedId: 'order-id',
    };
    ordersService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/orders/order-id')
      .expect(200)
      .expect(result);

    expect(ordersService.remove).toHaveBeenCalledWith('order-id');
  });
});
