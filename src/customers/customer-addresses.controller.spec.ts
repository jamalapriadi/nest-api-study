import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CustomerAddressesController } from './customer-addresses.controller.js';
import { CustomerAddressesService } from './customer-addresses.service.js';

describe('CustomerAddressesController', () => {
  let app: INestApplication;
  const customerAddressesService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const customerId = '11111111-1111-4111-8111-111111111111';
  const addressId = '22222222-2222-4222-8222-222222222222';

  const samplePayload = {
    recipientName: 'Budi Santoso',
    phone: '081234567890',
    address: 'Jl. Merdeka No. 10',
    city: 'Tegal',
    postalCode: '52111',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomerAddressesController],
      providers: [
        {
          provide: CustomerAddressesService,
          useValue: customerAddressesService,
        },
      ],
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

  it('returns all addresses for a customer', async () => {
    const addresses = [{ id: addressId, customerId, ...samplePayload }];
    customerAddressesService.findAll.mockResolvedValue(addresses);

    await request(app.getHttpServer())
      .get(`/customers/${customerId}/addresses`)
      .expect(200)
      .expect(addresses);

    expect(customerAddressesService.findAll).toHaveBeenCalledWith(customerId);
  });

  it('returns a single address for a customer', async () => {
    const address = { id: addressId, customerId, ...samplePayload };
    customerAddressesService.findById.mockResolvedValue(address);

    await request(app.getHttpServer())
      .get(`/customers/${customerId}/addresses/${addressId}`)
      .expect(200)
      .expect(address);

    expect(customerAddressesService.findById).toHaveBeenCalledWith(
      customerId,
      addressId,
    );
  });

  it('creates a new address for a customer', async () => {
    const address = { id: addressId, customerId, ...samplePayload };
    customerAddressesService.create.mockResolvedValue(address);

    await request(app.getHttpServer())
      .post(`/customers/${customerId}/addresses`)
      .send(samplePayload)
      .expect(201)
      .expect(address);

    expect(customerAddressesService.create).toHaveBeenCalledWith(
      customerId,
      samplePayload,
    );
  });

  it('rejects empty fields on create', async () => {
    await request(app.getHttpServer())
      .post(`/customers/${customerId}/addresses`)
      .send({ ...samplePayload, recipientName: '' })
      .expect(400);

    expect(customerAddressesService.create).not.toHaveBeenCalled();
  });

  it('updates an address for a customer', async () => {
    const updated = { id: addressId, customerId, ...samplePayload };
    customerAddressesService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put(`/customers/${customerId}/addresses/${addressId}`)
      .send(samplePayload)
      .expect(200)
      .expect(updated);

    expect(customerAddressesService.update).toHaveBeenCalledWith(
      customerId,
      addressId,
      samplePayload,
    );
  });

  it('removes an address for a customer', async () => {
    const result = {
      message: `Alamat ${addressId} berhasil dihapus`,
      deletedId: addressId,
    };
    customerAddressesService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete(`/customers/${customerId}/addresses/${addressId}`)
      .expect(200)
      .expect(result);

    expect(customerAddressesService.remove).toHaveBeenCalledWith(
      customerId,
      addressId,
    );
  });
});
