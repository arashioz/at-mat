import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsIn, IsNotEmpty, IsNumber, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { SALES_PRODUCT_SLUGS } from '../sales-outlets.catalog';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
const phone = ({ value }: { value: unknown }) => typeof value === 'string' ? value
  .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
  .replace(/[\s()\-]/g, '') : value;

export class SalesOutletDto {
  @ApiProperty() @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(160)
  name: string;

  @ApiProperty({ enum: ['store', 'distributor'] }) @IsIn(['store', 'distributor'])
  kind: 'store' | 'distributor';

  @ApiProperty() @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100)
  city: string;

  @ApiProperty() @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(700)
  address: string;

  @ApiPropertyOptional() @ValidateIf((_, value) => value !== undefined)
  @Transform(phone) @IsString() @Matches(/^(?:\+?\d{7,15})?$/, { message: 'شماره تماس معتبر وارد کنید.' })
  phone?: string;

  @ApiPropertyOptional() @ValidateIf((_, value) => value !== undefined)
  @Transform(trim) @IsString() @MaxLength(4000)
  description?: string;

  @ApiProperty({ minimum: -90, maximum: 90 }) @IsNumber() @Min(-90) @Max(90)
  latitude: number;

  @ApiProperty({ minimum: -180, maximum: 180 }) @IsNumber() @Min(-180) @Max(180)
  longitude: number;

  @ApiProperty({ type: [String], enum: SALES_PRODUCT_SLUGS })
  @IsArray() @ArrayMaxSize(6) @ArrayUnique() @IsIn(SALES_PRODUCT_SLUGS, { each: true })
  productSlugs: string[];

  @ApiPropertyOptional({ default: true }) @ValidateIf((_, value) => value !== undefined) @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false }) @ValidateIf((_, value) => value !== undefined) @IsBoolean()
  isSample?: boolean;
}
