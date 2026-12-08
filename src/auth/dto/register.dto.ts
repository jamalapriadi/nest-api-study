import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'Nama harus berupa teks' })
  @IsNotEmpty({ message: 'Nama tidak boleh kosong' })
  @MaxLength(65, { message: 'Nama maksimal 65 karakter' })
  readonly nama: string;

  @IsEmail({}, { message: 'Email harus valid' })
  @IsNotEmpty({ message: 'Email tidak boleh kosong' })
  @MaxLength(65, { message: 'Email maksimal 65 karakter' })
  readonly email: string;

  @IsOptional()
  @IsString({ message: 'Nomor telepon harus berupa teks' })
  @MaxLength(65, { message: 'Nomor telepon maksimal 65 karakter' })
  readonly phone?: string;

  @IsOptional()
  @IsString({ message: 'Alamat harus berupa teks' })
  readonly alamat?: string;

  @IsOptional()
  @IsString({ message: 'Foto harus berupa teks' })
  @MaxLength(65, { message: 'Foto maksimal 65 karakter' })
  readonly foto?: string;

  @IsString({ message: 'Password harus berupa teks' })
  @IsNotEmpty({ message: 'Password tidak boleh kosong' })
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  readonly password: string;

  @IsOptional()
  @IsString({ message: 'Konfirmasi password harus berupa teks' })
  @MinLength(8, { message: 'Konfirmasi password minimal 8 karakter' })
  readonly confirmPassword?: string;
}
