import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
import { SALES_PRODUCT_SLUGS } from '../../sales-outlets/sales-outlets.catalog';

export class CreateProductDto {
  @ApiProperty({ example: 'بیسکویت کره‌ای ۵۰۰ گرمی' })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @MaxLength(180)
  name: string;

  @ApiProperty({ example: 'BIS-500' })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @Matches(/^[A-Z0-9][A-Z0-9_-]{1,59}$/)
  sku: string;

  @ApiPropertyOptional({ example: 'بیسکویت' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'بسته', default: 'piece' })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiPropertyOptional({ example: 120000, description: 'قیمت به ریال؛ null یعنی هنوز ثبت نشده' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number | null;

  @ApiPropertyOptional({ example: 500, default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stockQuantity?: number | null;

  @ApiPropertyOptional({ example: 180 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  shelfLifeDays?: number;

  @IsOptional() @IsIn(['', ...SALES_PRODUCT_SLUGS]) flavor?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsNumber() @Min(1) netWeightGrams?: number;
  @IsOptional() @IsString() @Matches(/^(?:(?:products|branding|general)\/[a-zA-Z0-9][a-zA-Z0-9._-]*)?$/) imageKey?: string;
  @ValidateIf((_object, value) => value !== undefined) @IsBoolean() isActive?: boolean;
}
