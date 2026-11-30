import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsMongoId, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import { PageDto } from '../common/dto/page.dto';
import { CreateRecipeCommentDto, RecipeCommentsQueryDto } from '../recipes/dto/recipe-comment.dto';
export class CommentTargetDto extends RecipeCommentsQueryDto {
  @IsIn(['recipe', 'article', 'flavor']) kind: 'recipe' | 'article' | 'flavor';
  @IsString() @MaxLength(160) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) slug: string;
}
export class CreateCommentDto extends CreateRecipeCommentDto {
  @ValidateIf((_, value) => value !== undefined && value !== '')
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail() @MaxLength(254) email?: string;
}
export class AdminCommentsQueryDto extends PageDto {
  @IsOptional() @IsIn(['pending', 'approved', 'rejected', 'all']) status?: string;
  @IsOptional() @IsIn(['recipe', 'article', 'flavor']) kind?: string;
  @IsOptional() @IsString() @MaxLength(120) q?: string;
  @IsOptional() @IsMongoId() memberId?: string;
}
export class ModerateCommentDto {
  @IsIn(['pending', 'approved', 'rejected']) status: string;
  @IsString() @MaxLength(1000) note: string;
  @IsInt() @Min(0) revision: number;
}
