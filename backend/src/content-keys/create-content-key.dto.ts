import { Transform } from 'class-transformer';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
import { CONTENT_SCOPES, ContentScope } from './content-scopes';

export class CreateContentKeyDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @IsNotEmpty() @MaxLength(80)
  name: string;

  @IsArray() @ArrayNotEmpty() @ArrayUnique() @IsIn(CONTENT_SCOPES, { each: true })
  scopes: ContentScope[];

  @IsInt() @Min(1) @Max(365)
  expiresInDays: number;
}
