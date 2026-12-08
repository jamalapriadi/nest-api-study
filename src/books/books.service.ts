import { subject } from '@casl/ability';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Author } from '../author/entities/author.entity.js';
import { CaslAbilityFactory } from '../casl/casl-ability.factory.js';
import { Category } from '../categories/entities/categories.entity.js';
import { Publisher } from '../publishers/entities/publishers.entity.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { BookAuthor } from './entities/book-author.entity.js';
import { Book } from './entities/books.entity.js';

/**
 * BooksService mengelola logika bisnis CRUD buku beserta pemeriksaan ABAC (CASL)
 * pada level record untuk operasi update dan delete.
 */
@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    private readonly dataSource: DataSource,
    // Di-inject dari CaslModule untuk memeriksa kepemilikan objek buku (ABAC)
    private readonly caslAbilityFactory: CaslAbilityFactory,
  ) {}

  /**
   * Menampilkan semua data buku beserta relasi kategori, penerbit, dan pengarang.
   */
  async findAll(): Promise<Book[]> {
    return await this.bookRepository.find({
      relations: {
        category: true,
        publisher: true,
        bookAuthors: {
          author: true,
        },
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Menampilkan satu data buku berdasarkan ID beserta relasinya.
   */
  async findById(id: string): Promise<Book> {
    const book = await this.bookRepository.findOne({
      where: { id },
      relations: {
        category: true,
        publisher: true,
        bookAuthors: {
          author: true,
        },
      },
    });

    if (!book) {
      throw new NotFoundException(`Buku ${id} tidak ditemukan`);
    }

    return book;
  }

  /**
   * Menyimpan data buku baru dan relasi `book_authors` dalam satu transaksi database.
   * Penting: `authorId` diisi dari `userId` (req.user.id) di server, bukan dari body client,
   * agar client tidak bisa memalsukan pemilik buku.
   */
  async create(book: CreateBookDto, userId?: string): Promise<Book> {
    return await this.dataSource.transaction(async (manager) => {
      const { authorIds, ...bookData } = book;
      const uniqueAuthorIds = [...new Set(authorIds)];

      await this.validateRelations(
        manager,
        bookData.categoryId,
        bookData.publisherId,
        uniqueAuthorIds,
      );

      const newBook = manager.create(Book, {
        ...bookData,
        authorId: userId ?? null, // Pemilik record buku ditentukan oleh server
      });
      const savedBook = await manager.save(Book, newBook);

      // Simpan relasi buku dan pengarang ke tabel `book_authors`
      const bookAuthors = uniqueAuthorIds.map((authorId) =>
        manager.create(BookAuthor, {
          bookId: savedBook.id,
          authorId,
        }),
      );
      await manager.save(BookAuthor, bookAuthors);

      return await this.findByIdWithManager(manager, savedBook.id);
    });
  }

  /**
   * Memperbarui data buku berdasarkan ID dengan pemeriksaan ABAC (CASL):
   * 1. Muat record buku dari database.
   * 2. Bangun ability CASL untuk user yang sedang login.
   * 3. Cek `ability.can('edit', subject('book', book))`:
   *    - Admin (`book.edit`) -> boleh mengedit semua buku.
   *    - Editor (`book.edit.own`) -> hanya boleh mengedit jika `book.authorId === userId`.
   * 4. Jika ditolak, lempar 403 Forbidden sebelum perubahan disimpan.
   */
  async update(
    id: string,
    updateBook: CreateBookDto | UpdateBookDto,
    userId?: string,
  ): Promise<Book> {
    return await this.dataSource.transaction(async (manager) => {
      const book = await manager.findOneBy(Book, { id });

      if (!book) {
        throw new NotFoundException(`Buku ${id} tidak ditemukan`);
      }

      // Pemeriksaan ABAC di level record (setelah data ditemukan, sebelum diubah)
      if (userId) {
        const ability = await this.caslAbilityFactory.createForUser(userId);
        if (!ability.can('edit', subject('book', book))) {
          throw new ForbiddenException(
            'Anda hanya boleh mengedit buku milik sendiri',
          );
        }
      }

      const { authorIds, ...bookData } = updateBook;
      const uniqueAuthorIds = authorIds ? [...new Set(authorIds)] : undefined;

      await this.validateRelations(
        manager,
        bookData.categoryId,
        bookData.publisherId,
        uniqueAuthorIds,
      );

      const updatedBook = manager.merge(Book, book, bookData);
      await manager.save(Book, updatedBook);

      if (uniqueAuthorIds) {
        // Perbarui relasi di tabel `book_authors` (hapus yang lama, simpan yang baru)
        await manager.delete(BookAuthor, { bookId: id });

        const bookAuthors = uniqueAuthorIds.map((authorId) =>
          manager.create(BookAuthor, {
            bookId: id,
            authorId,
          }),
        );
        await manager.save(BookAuthor, bookAuthors);
      }

      return await this.findByIdWithManager(manager, id);
    });
  }

  /**
   * Menghapus data buku (soft delete) setelah memverifikasi izin `delete` melalui CASL.
   */
  async remove(
    id: string,
    userId?: string,
  ): Promise<{ message: string; deletedId: string }> {
    const book = await this.findById(id);

    if (userId) {
      const ability = await this.caslAbilityFactory.createForUser(userId);
      if (!ability.can('delete', subject('book', book))) {
        throw new ForbiddenException(
          'Anda tidak memiliki izin untuk menghapus buku ini',
        );
      }
    }

    await this.bookRepository.softDelete(id);

    return {
      message: `Buku ${id} berhasil dihapus`,
      deletedId: id,
    };
  }

  /**
   * Memvalidasi bahwa categoryId, publisherId, dan semua authorIds benar-benar ada di database.
   */
  private async validateRelations(
    manager: EntityManager,
    categoryId?: string,
    publisherId?: string | null,
    authorIds?: string[],
  ): Promise<void> {
    if (categoryId) {
      const category = await manager.findOneBy(Category, { id: categoryId });
      if (!category) {
        throw new NotFoundException(`Kategori ${categoryId} tidak ditemukan`);
      }
    }

    if (publisherId) {
      const publisher = await manager.findOneBy(Publisher, {
        id: publisherId,
      });
      if (!publisher) {
        throw new NotFoundException(`Publisher ${publisherId} tidak ditemukan`);
      }
    }

    if (authorIds && authorIds.length > 0) {
      const authors = await manager.findBy(Author, { id: In(authorIds) });
      if (authors.length !== authorIds.length) {
        const foundIds = new Set(authors.map((author) => author.id));
        const missingIds = authorIds.filter(
          (authorId) => !foundIds.has(authorId),
        );
        throw new NotFoundException(
          `Author ${missingIds.join(', ')} tidak ditemukan`,
        );
      }
    }
  }

  /**
   * Mengambil data buku lengkap dengan relasinya menggunakan EntityManager transaksi yang sedang aktif.
   */
  private async findByIdWithManager(
    manager: EntityManager,
    id: string,
  ): Promise<Book> {
    const book = await manager.findOne(Book, {
      where: { id },
      relations: {
        category: true,
        publisher: true,
        bookAuthors: {
          author: true,
        },
      },
    });

    if (!book) {
      throw new NotFoundException(`Buku ${id} tidak ditemukan`);
    }

    return book;
  }
}
