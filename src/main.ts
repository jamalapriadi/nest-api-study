import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common/pipes/validation.pipe.js';
import { TransformResponseInterceptor } from './interceptors/transform-response/transform-response.interceptor.js';

/**
 * Titik masuk utama (entry point) aplikasi NestJS.
 * Fungsi ini membuat instance aplikasi, mendaftarkan konfigurasi global
 * (ValidationPipe & TransformResponseInterceptor), lalu menjalankan server HTTP.
 */
async function bootstrap() {
  // Membuat instance aplikasi NestJS berdasarkan modul akar (AppModule)
  const app = await NestFactory.create(AppModule);

  // Mendaftarkan ValidationPipe secara global agar setiap request DTO otomatis divalidasi
  app.useGlobalPipes(
    new ValidationPipe({
      // Menghapus properti dari body/query yang tidak terdaftar di dalam DTO
      whitelist: true,
      // Mengembalikan error 400 jika ada properti tidak dikenal yang dikirim oleh client
      forbidNonWhitelisted: true,
      // Mengubah payload JSON mentah menjadi instance kelas DTO sesuai tipe yang didefinisikan
      transform: true,
      transformOptions: {
        // Mengaktifkan konversi tipe otomatis (misalnya string "123" di query menjadi number 123)
        enableImplicitConversion: true,
      },
    })
  )

  // Mendaftarkan interceptor global untuk membungkus semua response sukses ke format standar
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // Menjalankan server HTTP pada port dari environment variable PORT (default: 3000)
  await app.listen(process.env.PORT ?? 3000);
}
// Memanggil fungsi bootstrap untuk memulai aplikasi
await bootstrap();
