import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { PublishersController } from './publishers.controller.js';
import { PublishersService } from './publishers.service.js';

describe('PublishersController', () => {
  let app: INestApplication;
  const publishersService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublishersController],
      providers: [{ provide: PublishersService, useValue: publishersService }],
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

  it('returns all publishers', async () => {
    const publishers = [{ id: 'publisher-id', name: 'Gramedia' }];
    publishersService.findAll.mockResolvedValue(publishers);

    await request(app.getHttpServer())
      .get('/publishers')
      .expect(200)
      .expect(publishers);

    expect(publishersService.findAll).toHaveBeenCalledTimes(1);
  });

  it('returns a publisher by id', async () => {
    const publisher = { id: 'publisher-id', name: 'Gramedia' };
    publishersService.findById.mockResolvedValue(publisher);

    await request(app.getHttpServer())
      .get('/publishers/publisher-id')
      .expect(200)
      .expect(publisher);

    expect(publishersService.findById).toHaveBeenCalledWith('publisher-id');
  });

  it('passes the request body to the publisher service', async () => {
    const publisher = { id: 'publisher-id', name: 'Gramedia' };
    publishersService.create.mockResolvedValue(publisher);

    await request(app.getHttpServer())
      .post('/publishers')
      .send({ name: 'Gramedia' })
      .expect(201)
      .expect(publisher);

    expect(publishersService.create).toHaveBeenCalledWith({ name: 'Gramedia' });
  });

  it('rejects empty name on create', async () => {
    await request(app.getHttpServer())
      .post('/publishers')
      .send({ name: '' })
      .expect(400);

    expect(publishersService.create).not.toHaveBeenCalled();
  });

  it('updates a publisher by id', async () => {
    const updated = { id: 'publisher-id', name: 'Erlangga' };
    publishersService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/publishers/publisher-id')
      .send({ name: 'Erlangga' })
      .expect(200)
      .expect(updated);

    expect(publishersService.update).toHaveBeenCalledWith('publisher-id', {
      name: 'Erlangga',
    });
  });

  it('removes a publisher by id', async () => {
    const result = {
      message: 'Publisher publisher-id berhasil dihapus',
      deletedId: 'publisher-id',
    };
    publishersService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/publishers/publisher-id')
      .expect(200)
      .expect(result);

    expect(publishersService.remove).toHaveBeenCalledWith('publisher-id');
  });
});
