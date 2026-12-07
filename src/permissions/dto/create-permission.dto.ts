import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreatePermissionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly name: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  readonly description?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  readonly isActive?: boolean;
}
