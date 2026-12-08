import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';

describe('BooksController', () => {
  let app: INestApplication;
  const booksService = {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const categoryId = '11111111-1111-4111-8111-111111111111';
  const publisherId = '22222222-2222-4222-8222-222222222222';
  const authorId1 = '33333333-3333-4333-8333-333333333333';
  const authorId2 = '44444444-4444-4444-8444-444444444444';

  const samplePayload = {
    title: 'Clean Code',
    isbn: '978-0132350884',
    publishedYear: 2008,
    stock: 10,
    price: 150000,
    categoryId,
    publisherId,
    authorIds: [authorId1, authorId2],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BooksController],
      providers: [{ provide: BooksService, useValue: booksService }],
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

  it('returns all books', async () => {
    const books = [{ id: 'book-id', ...samplePayload }];
    booksService.findAll.mockResolvedValue(books);

    await request(app.getHttpServer())
      .get('/books')
      .expect(200)
      .expect(books);

    expect(booksService.findAll).toHaveBeenCalledTimes(1);
  });

  it('returns a book by id', async () => {
    const book = { id: 'book-id', ...samplePayload };
    booksService.findById.mockResolvedValue(book);

    await request(app.getHttpServer())
      .get('/books/book-id')
      .expect(200)
      .expect(book);

    expect(booksService.findById).toHaveBeenCalledWith('book-id');
  });

  it('passes the request body with authorIds to the book service', async () => {
    const book = { id: 'book-id', ...samplePayload };
    booksService.create.mockResolvedValue(book);

    await request(app.getHttpServer())
      .post('/books')
      .send(samplePayload)
      .expect(201)
      .expect(book);

    expect(booksService.create).toHaveBeenCalledWith(samplePayload, undefined);
  });

  it('rejects create when authorIds is empty or invalid', async () => {
    await request(app.getHttpServer())
      .post('/books')
      .send({ ...samplePayload, authorIds: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/books')
      .send({ ...samplePayload, authorIds: ['bukan-uuid'] })
      .expect(400);

    expect(booksService.create).not.toHaveBeenCalled();
  });

  it('updates a book by id', async () => {
    const updatedPayload = {
      ...samplePayload,
      title: 'Clean Architecture',
      authorIds: [authorId1],
    };
    const updated = { id: 'book-id', ...updatedPayload };
    booksService.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .put('/books/book-id')
      .send(updatedPayload)
      .expect(200)
      .expect(updated);

    expect(booksService.update).toHaveBeenCalledWith(
      'book-id',
      updatedPayload,
      undefined,
    );
  });

  it('removes a book by id', async () => {
    const result = {
      message: 'Buku book-id berhasil dihapus',
      deletedId: 'book-id',
    };
    booksService.remove.mockResolvedValue(result);

    await request(app.getHttpServer())
      .delete('/books/book-id')
      .expect(200)
      .expect(result);

    expect(booksService.remove).toHaveBeenCalledWith('book-id', undefined);
  });
});
