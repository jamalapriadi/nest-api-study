import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesController', () => {
  let app: INestApplication;
  const categoriesService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: categoriesService }],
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

  it('returns all categories', async () => {
    const categories = [{ id: 'category-id', name: 'Programming' }];
    categoriesService.findAll.mockResolvedValue(categories);

    await request(app.getHttpServer())
      .get('/categories')
      .expect(200)
      .expect(categories);

    expect(categoriesService.findAll).toHaveBeenCalledTimes(1);
  });

  it('returns a category by id', async () => {
    const category = { id: 'category-id', name: 'Programming' };
    categoriesService.findById.mockResolvedValue(category);

    await request(app.getHttpServer())
      .get('/categories/category-id')
      .expect(200)
      .expect(category);

    expect(categoriesService.findById).toHaveBeenCalledWith('category-id');
  });

  it('passes the request body to the category service', async () => {
    const category = { id: 'category-id', name: 'Programming' };
    categoriesService.create.mockResolvedValue(category);

    await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'Programming' })
      .expect(201)
      .expect(category);

    expect(categoriesService.create).toHaveBeenCalledWith({
      name: 'Programming',
    });
  });

  it('rejects empty name on create', async () => {
    await request(app.getHttpServer())
      .post('/categories')
      .send({ name: '' })
      .expect(400);

    expect(categoriesService.create).not.toHaveBeenCalled();
  });

  it('updates a category by id', async () => {
    const updated = { id: 'category-id', name: 'Database' };
    categoriesService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/categories/category-id')
      .send({ name: 'Database' })
      .expect(200)
      .expect(updated);

    expect(categoriesService.update).toHaveBeenCalledWith('category-id', {
      name: 'Database',
    });
  });

  it('removes a category by id', async () => {
    const result = {
      message: 'Kategori category-id berhasil dihapus',
      deletedId: 'category-id',
    };
    categoriesService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/categories/category-id')
      .expect(200)
      .expect(result);

    expect(categoriesService.remove).toHaveBeenCalledWith('category-id');
  });
});
