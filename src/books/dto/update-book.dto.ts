import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateBookDto {
  @IsOptional()
  @IsString({ message: 'Title harus berupa teks' })
  @MaxLength(100, { message: 'Title maksimal 100 karakter' })
  readonly title?: string;

  @IsOptional()
  @IsString({ message: 'ISBN harus berupa teks' })
  @MaxLength(50, { message: 'ISBN maksimal 50 karakter' })
  readonly isbn?: string;

  @IsOptional()
  @IsInt({ message: 'Published Year harus berupa angka' })
  readonly publishedYear?: number;

  @IsOptional()
  @IsBoolean({ message: 'isAvailable harus berupa boolean' })
  readonly isAvailable?: boolean;

  @IsOptional()
  @IsInt({ message: 'Stock harus berupa angka' })
  @Min(0, { message: 'Stock tidak boleh kurang dari 0' })
  readonly stock?: number;

  @IsOptional()
  @IsNumber({}, { message: 'Price harus berupa angka' })
  @Min(0, { message: 'Price tidak boleh kurang dari 0' })
  readonly price?: number;

  @IsOptional()
  @IsUUID(undefined, { message: 'Category ID harus berupa UUID yang valid' })
  readonly categoryId?: string;

  @IsOptional()
  @IsUUID(undefined, { message: 'Publisher ID harus berupa UUID yang valid' })
  readonly publisherId?: string | null;

  @IsOptional()
  @IsArray({ message: 'Author harus berupa array' })
  @ArrayMinSize(1, { message: 'Minimal harus memiliki 1 author' })
  @IsUUID(undefined, {
    each: true,
    message: 'Setiap Author ID harus berupa UUID yang valid',
  })
  readonly authorIds?: string[];
}
