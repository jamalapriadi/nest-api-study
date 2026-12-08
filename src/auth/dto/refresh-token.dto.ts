import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString({ message: 'Refresh token harus berupa teks' })
  @IsNotEmpty({ message: 'Refresh token tidak boleh kosong' })
  readonly refreshToken: string;
}
