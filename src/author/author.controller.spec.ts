import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { AuthorController } from './author.controller.js';
import { AuthorService } from './author.service.js';

describe('AuthorController', () => {
  let app: INestApplication;
  const authorService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const samplePayload = {
    nama_pengarang: 'Andrea Hirata',
    foto: 'andrea.jpg',
    alamat: 'Belitung',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthorController],
      providers: [{ provide: AuthorService, useValue: authorService }],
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

  it('returns all authors', async () => {
    const authors = [{ id: 'author-id', ...samplePayload }];
    authorService.findAll.mockResolvedValue(authors);

    await request(app.getHttpServer())
      .get('/author')
      .expect(200)
      .expect(authors);

    expect(authorService.findAll).toHaveBeenCalledTimes(1);
  });

  it('returns an author by id', async () => {
    const author = { id: 'author-id', ...samplePayload };
    authorService.findById.mockResolvedValue(author);

    await request(app.getHttpServer())
      .get('/author/author-id')
      .expect(200)
      .expect(author);

    expect(authorService.findById).toHaveBeenCalledWith('author-id');
  });

  it('passes the request body to the author service', async () => {
    const author = { id: 'author-id', ...samplePayload };
    authorService.create.mockResolvedValue(author);

    await request(app.getHttpServer())
      .post('/author')
      .send(samplePayload)
      .expect(201)
      .expect(author);

    expect(authorService.create).toHaveBeenCalledWith(samplePayload);
  });

  it('rejects empty fields on create', async () => {
    await request(app.getHttpServer())
      .post('/author')
      .send({ nama_pengarang: '', foto: '', alamat: '' })
      .expect(400);

    expect(authorService.create).not.toHaveBeenCalled();
  });

  it('updates an author by id', async () => {
    const updatedPayload = {
      nama_pengarang: 'Tere Liye',
      foto: 'tereliye.jpg',
      alamat: 'Sumatera Selatan',
    };
    const updated = { id: 'author-id', ...updatedPayload };
    authorService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/author/author-id')
      .send(updatedPayload)
      .expect(200)
      .expect(updated);

    expect(authorService.update).toHaveBeenCalledWith(
      'author-id',
      updatedPayload,
    );
  });

  it('removes an author by id', async () => {
    const result = {
      message: 'Author author-id berhasil dihapus',
      deletedId: 'author-id',
    };
    authorService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/author/author-id')
      .expect(200)
      .expect(result);

    expect(authorService.remove).toHaveBeenCalledWith('author-id');
  });
});
