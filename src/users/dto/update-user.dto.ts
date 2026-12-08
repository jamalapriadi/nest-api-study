import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString({ message: 'Nama harus berupa teks' })
  @MaxLength(65, { message: 'Nama maksimal 65 karakter' })
  readonly nama?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Email harus valid' })
  @MaxLength(65, { message: 'Email maksimal 65 karakter' })
  readonly email?: string;

  @IsOptional()
  @IsString({ message: 'Password harus berupa teks' })
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  readonly password?: string;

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

  @IsOptional()
  @IsBoolean({ message: 'isActive harus berupa boolean' })
  readonly isActive?: boolean;
}
