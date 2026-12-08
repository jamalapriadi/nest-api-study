import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Author } from '../author/entities/author.entity.js';
import { CaslAbilityFactory } from '../casl/casl-ability.factory.js';
import { Category } from '../categories/entities/categories.entity.js';
import { Publisher } from '../publishers/entities/publishers.entity.js';
import { BooksService } from './books.service.js';
import { BookAuthor } from './entities/book-author.entity.js';
import { Book } from './entities/books.entity.js';

describe('BooksService', () => {
  let service: BooksService;

  const bookRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    softDelete: vi.fn(),
  };

  const manager = {
    findOneBy: vi.fn(),
    findBy: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    merge: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  };

  const dataSource = {
    transaction: vi.fn((callback: (em: typeof manager) => Promise<unknown>) =>
      callback(manager),
    ),
  };

  const caslAbilityFactory = {
    createForUser: vi.fn(),
  };

  const bookId = '00000000-0000-4000-8000-000000000000';
  const categoryId = '11111111-1111-4111-8111-111111111111';
  const publisherId = '22222222-2222-4222-8222-222222222222';
  const authorId1 = '33333333-3333-4333-8333-333333333333';
  const authorId2 = '44444444-4444-4444-8444-444444444444';

  const sampleDto = {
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
      providers: [
        BooksService,
        {
          provide: getRepositoryToken(Book),
          useValue: bookRepository,
        },
        {
          provide: DataSource,
          useValue: dataSource,
        },
        {
          provide: CaslAbilityFactory,
          useValue: caslAbilityFactory,
        },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns all books with relations ordered by createdAt DESC', async () => {
    const books = [{ id: bookId, title: 'Clean Code' }];
    bookRepository.find.mockResolvedValue(books);

    const result = await service.findAll();

    expect(result).toEqual(books);
    expect(bookRepository.find).toHaveBeenCalledWith({
      relations: {
        category: true,
        publisher: true,
        bookAuthors: {
          author: true,
        },
      },
      order: { createdAt: 'DESC' },
    });
  });

  it('returns a book by id with relations', async () => {
    const book = { id: bookId, title: 'Clean Code' };
    bookRepository.findOne.mockResolvedValue(book);

    const result = await service.findById(bookId);

    expect(result).toEqual(book);
    expect(bookRepository.findOne).toHaveBeenCalledWith({
      where: { id: bookId },
      relations: {
        category: true,
        publisher: true,
        bookAuthors: {
          author: true,
        },
      },
    });
  });

  it('throws NotFoundException when book is not found', async () => {
    bookRepository.findOne.mockResolvedValue(null);

    await expect(service.findById('missing-id')).rejects.toThrow(
      new NotFoundException('Buku missing-id tidak ditemukan'),
    );
  });

  it('creates a book and saves relations to book_authors in a transaction', async () => {
    const { authorIds: _, ...bookData } = sampleDto;
    const createdBook = { id: bookId, ...bookData };
    const bookWithRelations = {
      ...createdBook,
      bookAuthors: [
        { bookId, authorId: authorId1 },
        { bookId, authorId: authorId2 },
      ],
    };

    manager.findOneBy
      .mockResolvedValueOnce({ id: categoryId })
      .mockResolvedValueOnce({ id: publisherId });
    manager.findBy.mockResolvedValueOnce([
      { id: authorId1 },
      { id: authorId2 },
    ]);
    manager.create.mockImplementation((_entity, data) => data);
    manager.save
      .mockResolvedValueOnce(createdBook)
      .mockResolvedValueOnce(bookWithRelations.bookAuthors);
    manager.findOne.mockResolvedValueOnce(bookWithRelations);

    const result = await service.create({
      ...sampleDto,
      authorIds: [authorId1, authorId2, authorId1],
    });

    expect(result).toEqual(bookWithRelations);
    expect(manager.findOneBy).toHaveBeenNthCalledWith(1, Category, {
      id: categoryId,
    });
    expect(manager.findOneBy).toHaveBeenNthCalledWith(2, Publisher, {
      id: publisherId,
    });
    expect(manager.create).toHaveBeenCalledWith(Book, {
      ...bookData,
      authorId: null,
    });
    expect(manager.save).toHaveBeenNthCalledWith(1, Book, {
      ...bookData,
      authorId: null,
    });
    expect(manager.save).toHaveBeenNthCalledWith(2, BookAuthor, [
      { bookId, authorId: authorId1 },
      { bookId, authorId: authorId2 },
    ]);
  });

  it('throws NotFoundException on create if an author does not exist', async () => {
    manager.findOneBy
      .mockResolvedValueOnce({ id: categoryId })
      .mockResolvedValueOnce({ id: publisherId });
    manager.findBy.mockResolvedValueOnce([{ id: authorId1 }]);

    await expect(service.create(sampleDto)).rejects.toThrow(
      new NotFoundException(`Author ${authorId2} tidak ditemukan`),
    );

    expect(manager.save).not.toHaveBeenCalled();
  });

  it('updates a book and replaces its book_authors relations', async () => {
    const existingBook = { id: bookId, title: 'Old Title' };
    const updateDto = {
      ...sampleDto,
      title: 'Clean Architecture',
      authorIds: [authorId2],
    };
    const { authorIds: _, ...bookData } = updateDto;
    const mergedBook = { id: bookId, ...bookData };
    const bookWithRelations = {
      ...mergedBook,
      bookAuthors: [{ bookId, authorId: authorId2 }],
    };

    manager.findOneBy
      .mockResolvedValueOnce(existingBook)
      .mockResolvedValueOnce({ id: categoryId })
      .mockResolvedValueOnce({ id: publisherId });
    manager.findBy.mockResolvedValueOnce([{ id: authorId2 }]);
    manager.merge.mockReturnValueOnce(mergedBook);
    manager.create.mockImplementation((_entity, data) => data);
    manager.save
      .mockResolvedValueOnce(mergedBook)
      .mockResolvedValueOnce(bookWithRelations.bookAuthors);
    manager.delete.mockResolvedValueOnce({ affected: 2 });
    manager.findOne.mockResolvedValueOnce(bookWithRelations);

    const result = await service.update(bookId, updateDto);

    expect(result).toEqual(bookWithRelations);
    expect(manager.merge).toHaveBeenCalledWith(Book, existingBook, bookData);
    expect(manager.save).toHaveBeenNthCalledWith(1, Book, mergedBook);
    expect(manager.delete).toHaveBeenCalledWith(BookAuthor, { bookId });
    expect(manager.save).toHaveBeenNthCalledWith(2, BookAuthor, [
      { bookId, authorId: authorId2 },
    ]);
    expect(manager.findBy).toHaveBeenCalledWith(Author, expect.anything());
  });

  it('soft deletes an existing book', async () => {
    bookRepository.findOne.mockResolvedValue({ id: bookId });
    bookRepository.softDelete.mockResolvedValue({ affected: 1 });

    const result = await service.remove(bookId);

    expect(result).toEqual({
      message: `Buku ${bookId} berhasil dihapus`,
      deletedId: bookId,
    });
    expect(bookRepository.softDelete).toHaveBeenCalledWith(bookId);
  });

  it('rejects update with ForbiddenException when CASL denies access', async () => {
    const existingBook = { id: bookId, title: 'Andi Book', authorId: 'andi-id' };
    manager.findOneBy.mockResolvedValueOnce(existingBook);
    caslAbilityFactory.createForUser.mockResolvedValueOnce({
      can: vi.fn().mockReturnValue(false),
    });

    await expect(
      service.update(bookId, { title: 'Hacked' }, 'budi-id'),
    ).rejects.toThrow(ForbiddenException);
  });
});
