import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { ShipmentStatus } from '../config/enum.js';
import { ShipmentsController } from './shipments.controller.js';
import { ShipmentsService } from './shipments.service.js';

describe('ShipmentsController', () => {
  let app: INestApplication;
  const shipmentsService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const orderId = '11111111-1111-4111-8111-111111111111';
  const samplePayload = {
    orderId,
    courier: 'JNE',
    trackingNumber: 'JNE123456',
    status: ShipmentStatus.SHIPPED,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ShipmentsController],
      providers: [{ provide: ShipmentsService, useValue: shipmentsService }],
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

  it('returns all shipments', async () => {
    const shipments = [{ id: 'shipment-id', ...samplePayload }];
    shipmentsService.findAll.mockResolvedValue(shipments);

    await request(app.getHttpServer())
      .get('/shipments')
      .expect(200)
      .expect(shipments);
  });

  it('returns a shipment by id', async () => {
    const shipment = { id: 'shipment-id', ...samplePayload };
    shipmentsService.findById.mockResolvedValue(shipment);

    await request(app.getHttpServer())
      .get('/shipments/shipment-id')
      .expect(200)
      .expect(shipment);

    expect(shipmentsService.findById).toHaveBeenCalledWith('shipment-id');
  });

  it('creates a new shipment', async () => {
    const shipment = { id: 'shipment-id', ...samplePayload };
    shipmentsService.create.mockResolvedValue(shipment);

    await request(app.getHttpServer())
      .post('/shipments')
      .send(samplePayload)
      .expect(201)
      .expect(shipment);

    expect(shipmentsService.create).toHaveBeenCalledWith(samplePayload);
  });

  it('rejects invalid shipment status or missing courier', async () => {
    await request(app.getHttpServer())
      .post('/shipments')
      .send({ orderId, courier: '' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/shipments')
      .send({ ...samplePayload, status: 'invalid-status' })
      .expect(400);

    expect(shipmentsService.create).not.toHaveBeenCalled();
  });

  it('updates a shipment by id', async () => {
    const updated = { id: 'shipment-id', ...samplePayload };
    shipmentsService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/shipments/shipment-id')
      .send(samplePayload)
      .expect(200)
      .expect(updated);

    expect(shipmentsService.update).toHaveBeenCalledWith(
      'shipment-id',
      samplePayload,
    );
  });

  it('removes a shipment by id', async () => {
    const result = {
      message: 'Shipment shipment-id berhasil dihapus',
      deletedId: 'shipment-id',
    };
    shipmentsService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/shipments/shipment-id')
      .expect(200)
      .expect(result);

    expect(shipmentsService.remove).toHaveBeenCalledWith('shipment-id');
  });
});
