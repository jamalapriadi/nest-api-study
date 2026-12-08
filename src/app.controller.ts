import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';

/**
 * Controller akar aplikasi yang menangani request pada endpoint dasar (`/`).
 * Decorator @Controller() tanpa argumen menandakan prefix rute kosong (root).
 */
@Controller()
export class AppController {
  // Dependency Injection: NestJS otomatis menyuntikkan instance AppService
  constructor(private readonly appService: AppService) {}

  /**
   * Menangani HTTP GET pada endpoint `/`.
   * Berguna sebagai health-check sederhana untuk memastikan server berjalan.
   */
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
