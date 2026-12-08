import { ValueTransformer } from 'typeorm';

/**
 * Transformer kolom TypeORM untuk tipe data DECIMAL/NUMERIC di PostgreSQL.
 * Secara default, driver PostgreSQL/TypeORM mengembalikan kolom DECIMAL sebagai string
 * untuk menjaga presisi. Transformer ini mengonversinya menjadi tipe `number` di aplikasi.
 */
export const decimalTransformer: ValueTransformer = {
  // Dipanggil saat menulis data dari aplikasi ke database (diteruskan apa adanya)
  to: (value?: number | null) => value,
  // Dipanggil saat membaca data dari database ke aplikasi (string -> number via parseFloat)
  from: (value?: string | null) =>
    value === null || value === undefined ? value : parseFloat(value),
};