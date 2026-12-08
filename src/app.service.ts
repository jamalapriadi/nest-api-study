import { Injectable } from '@nestjs/common';

/**
 * Service akar aplikasi yang berisi logika bisnis sederhana untuk AppController.
 * Decorator @Injectable() menandai kelas ini agar bisa dikelola oleh sistem
 * Dependency Injection (DI) NestJS dan disuntikkan ke kelas lain.
 */
@Injectable()
export class AppService {
  /**
   * Mengembalikan pesan sapaan standar untuk endpoint root (`GET /`).
   */
  getHello(): string {
    return 'Hello World!';
  }
}
