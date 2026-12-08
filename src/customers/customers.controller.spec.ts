import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';

describe('CustomersController', () => {
  let app: INestApplication;
  const customersService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const samplePayload = {
    nama: 'Budi Santoso',
    email: 'budi@example.com',
    phone: '081234567890',
    password: 'password123',
    alamat: 'Tegal',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [{ provide: CustomersService, useValue: customersService }],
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
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('returns all customers', async () => {
    const customers = [{ id: 'customer-id', ...samplePayload }];
    customersService.findAll.mockResolvedValue(customers);

    await request(app.getHttpServer())
      .get('/customers')
      .expect(200)
      .expect(customers);
  });

  it('returns a customer by id', async () => {
    const customer = { id: 'customer-id', ...samplePayload };
    customersService.findById.mockResolvedValue(customer);

    await request(app.getHttpServer())
      .get('/customers/customer-id')
      .expect(200)
      .expect(customer);

    expect(customersService.findById).toHaveBeenCalledWith('customer-id');
  });

  it('creates a new customer', async () => {
    const customer = { id: 'customer-id', ...samplePayload };
    customersService.create.mockResolvedValue(customer);

    await request(app.getHttpServer())
      .post('/customers')
      .send(samplePayload)
      .expect(201)
      .expect(customer);

    expect(customersService.create).toHaveBeenCalledWith(samplePayload);
  });

  it('rejects invalid email on create', async () => {
    await request(app.getHttpServer())
      .post('/customers')
      .send({ ...samplePayload, email: 'bukan-email' })
      .expect(400);

    expect(customersService.create).not.toHaveBeenCalled();
  });

  it('updates a customer by id', async () => {
    const updated = { id: 'customer-id', ...samplePayload };
    customersService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/customers/customer-id')
      .send(samplePayload)
      .expect(200)
      .expect(updated);

    expect(customersService.update).toHaveBeenCalledWith(
      'customer-id',
      samplePayload,
    );
  });

  it('removes a customer by id', async () => {
    const result = {
      message: 'Customer customer-id berhasil dihapus',
      deletedId: 'customer-id',
    };
    customersService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/customers/customer-id')
      .expect(200)
      .expect(result);

    expect(customersService.remove).toHaveBeenCalledWith('customer-id');
  });
});
