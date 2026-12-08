import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BooksModule } from './books/books.module.js';
import { AuthModule } from './auth/auth.module.js';
import { LogMiddlewareMiddleware } from './middlewares/log-middleware/log-middleware.middleware.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Joi from 'joi';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module.js';
import { AuthorModule } from './author/author.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { PublishersModule } from './publishers/publishers.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ShipmentsModule } from './shipments/shipments.module.js';
import { RolesModule } from './roles/roles.module.js';
import { PermissionsModule } from './permissions/permissions.module.js';
import { CommonModule } from './common/common.module.js';
import { CaslModule } from './casl/casl.module.js';
  

/**
 * Modul akar (Root Module) dari aplikasi NestJS.
 * Decorator @Module menyatukan seluruh modul fitur, konfigurasi environment,
 * koneksi database TypeORM, controller, dan provider utama aplikasi.
 */
@Module({
  imports: [
    // Modul fitur buku dan autentikasi
    BooksModule, 
    AuthModule,
    // Konfigurasi pembacaan file .env dan validasi variabel environment saat startup menggunakan Joi
    ConfigModule.forRoot({
      // Membuat ConfigService tersedia di seluruh modul tanpa perlu import ulang
      isGlobal: true,
      // Skema validasi Joi: aplikasi akan gagal start lebih awal jika variabel wajib tidak diset
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        NODE_ENV: Joi.string()
          .valid('development','staging','production')
          .default('development'),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_DATABASE: Joi.string().required(),
        JWT_SECRET: Joi.string().required(),
        JWT_EXPIRES_IN: Joi.string().default('15m'),
      })
    }),

    // Konfigurasi koneksi database PostgreSQL secara asinkron menggunakan ConfigService
    TypeOrmModule.forRootAsync({
      // Menyuntikkan ConfigService agar dapat dipakai di dalam fungsi useFactory
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),

        // Memuat otomatis semua entity yang didaftarkan melalui TypeOrmModule.forFeature() di tiap modul
        autoLoadEntities:true, 

        // Matikan synchronize agar skema dikelola melalui migrasi (lebih aman untuk produksi)
        synchronize: false
      })
    }),

    // Modul-modul domain/fitur aplikasi
    UsersModule,

    AuthorModule,

    CustomersModule,

    CategoriesModule,

    PublishersModule,

    OrdersModule,

    PaymentsModule,

    ShipmentsModule,

    RolesModule,

    PermissionsModule,

    // Modul utilitas bersama dan modul otorisasi CASL (RBAC/ABAC)
    CommonModule,

    CaslModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule{
  /**
   * Mendaftarkan middleware HTTP pada aplikasi.
   * Implementasi interface NestModule memungkinkan kita mengatur middleware
   * yang berjalan sebelum request masuk ke route handler.
   */
  configure(consumer: MiddlewareConsumer) {
    // Menerapkan LogMiddlewareMiddleware ke semua rute ('*') untuk mencatat setiap request HTTP
    consumer.apply(LogMiddlewareMiddleware).forRoutes('*');
  }
}
