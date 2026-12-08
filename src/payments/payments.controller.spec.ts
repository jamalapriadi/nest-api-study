import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { PaymentStatus } from '../config/enum.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

describe('PaymentsController', () => {
  let app: INestApplication;
  const paymentsService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const orderId = '11111111-1111-4111-8111-111111111111';
  const samplePayload = {
    orderId,
    paymentMethod: 'bank_transfer',
    amount: 150000,
    status: PaymentStatus.PAID,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [{ provide: PaymentsService, useValue: paymentsService }],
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

  it('returns all payments', async () => {
    const payments = [{ id: 'payment-id', ...samplePayload }];
    paymentsService.findAll.mockResolvedValue(payments);

    await request(app.getHttpServer())
      .get('/payments')
      .expect(200)
      .expect(payments);
  });

  it('returns a payment by id', async () => {
    const payment = { id: 'payment-id', ...samplePayload };
    paymentsService.findById.mockResolvedValue(payment);

    await request(app.getHttpServer())
      .get('/payments/payment-id')
      .expect(200)
      .expect(payment);

    expect(paymentsService.findById).toHaveBeenCalledWith('payment-id');
  });

  it('creates a new payment', async () => {
    const payment = { id: 'payment-id', ...samplePayload };
    paymentsService.create.mockResolvedValue(payment);

    await request(app.getHttpServer())
      .post('/payments')
      .send(samplePayload)
      .expect(201)
      .expect(payment);

    expect(paymentsService.create).toHaveBeenCalledWith(samplePayload);
  });

  it('rejects invalid payment status or missing orderId', async () => {
    await request(app.getHttpServer())
      .post('/payments')
      .send({ orderId: 'invalid', paymentMethod: 'qris' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/payments')
      .send({ ...samplePayload, status: 'invalid-status' })
      .expect(400);

    expect(paymentsService.create).not.toHaveBeenCalled();
  });

  it('updates a payment by id', async () => {
    const updated = { id: 'payment-id', ...samplePayload };
    paymentsService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/payments/payment-id')
      .send(samplePayload)
      .expect(200)
      .expect(updated);

    expect(paymentsService.update).toHaveBeenCalledWith(
      'payment-id',
      samplePayload,
    );
  });

  it('removes a payment by id', async () => {
    const result = {
      message: 'Payment payment-id berhasil dihapus',
      deletedId: 'payment-id',
    };
    paymentsService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/payments/payment-id')
      .expect(200)
      .expect(result);

    expect(paymentsService.remove).toHaveBeenCalledWith('payment-id');
  });
});
