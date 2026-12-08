import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

/**
 * Struktur standar JSON response yang dikembalikan oleh seluruh endpoint API.
 * Tipe generik `<T>` merepresentasikan tipe data payload di dalam properti `data`.
 */
export interface StandardResponse<T> {
  success: boolean;
  message: string;
  statusCode: number;
  data: T;
}

/**
 * Global Interceptor untuk menyeragamkan format response sukses dari semua controller.
 * Dengan interceptor ini, controller cukup mengembalikan data mentahnya saja,
 * lalu interceptor otomatis membungkusnya ke format `StandardResponse`.
 */
@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<T, StandardResponse<T>> {
  /**
   * Mencegat alur eksekusi route handler dan memodifikasi nilai kembaliannya
   * menggunakan operator RxJS `map`.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<StandardResponse<T>> {
    // Mengambil konteks HTTP untuk mengakses objek response Express
    const httpContext = context.switchToHttp();
    const response = httpContext.getResponse();
    // Membaca HTTP status code yang ditetapkan oleh NestJS/controller (misal 200, 201)
    const statusCode = response.statusCode;

    // Menjalankan route handler (next.handle()) lalu membungkus hasilnya ke format standar
    return next.handle().pipe(
      map((data) => ({
        success: true,
        message: 'Data berhasil diambil',
        statusCode: statusCode,
        // Jika controller mengembalikan undefined, ubah menjadi null agar konsisten di JSON
        data: data ??null
      }))
    );
  }
}
