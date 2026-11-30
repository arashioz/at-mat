import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsDefined, IsIn, IsInt, IsObject, IsOptional, IsString,
  Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { CreateArticleDto } from '../articles/dto/article.dto';
import { RecipeFieldsDto } from '../recipes/dto/recipe.dto';

export class ContentPageDto {
  @Type(() => Number) @IsInt() @Min(0) @Max(100_000)
  offset = 0;

  @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 25;
}

export class ArticleVersionDto {
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  expectedUpdatedAt: string;
}

export class EditArticleFieldsDto extends PartialType(CreateArticleDto, { skipNullProperties: false }) {}

export class EditArticleDto extends ArticleVersionDto {
  @IsObject() @ValidateNested() @Type(() => EditArticleFieldsDto)
  changes: EditArticleFieldsDto;
}

export class SetArticlePublicationDto extends ArticleVersionDto {
  @IsIn(['draft', 'published'])
  status: 'draft' | 'published';
}

export class ContentRecipeRevisionDto {
  @IsDefined() @IsInt() @Min(0)
  expectedRevision: number;
}

export class EditRecipeDto extends ContentRecipeRevisionDto {
  @IsObject() @ValidateNested() @Type(() => RecipeFieldsDto)
  draft: RecipeFieldsDto;
}

class OpenAIImageRefDto {
  @IsString() @MaxLength(255)
  name: string;

  @IsString() @MaxLength(255)
  id: string;

  @IsIn(['image/png', 'image/jpeg', 'image/webp'])
  mime_type: string;

  @IsString() @MaxLength(4096)
  download_link: string;
}

export class ImportImageDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1) @IsObject({ each: true })
  @ValidateNested({ each: true }) @Type(() => OpenAIImageRefDto)
  openaiFileIdRefs: OpenAIImageRefDto[];

  @IsOptional() @IsString() @MaxLength(240)
  description?: string;
}
