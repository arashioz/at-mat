import { Body, Controller, Get, Header, HttpCode, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ArticlesService } from '../articles/articles.service';
import { CreateArticleDto } from '../articles/dto/article.dto';
import { ContentKeyGuard, ContentRequest } from '../content-keys/content-key.guard';
import { RequireContentScope } from '../content-keys/content-scopes';
import { CreateRecipeDto } from '../recipes/dto/recipe.dto';
import { RecipesService } from '../recipes/recipes.service';
import { StorageService } from '../storage/storage.service';
import { downloadChatGptImage } from './chatgpt-image';
import {
  ContentPageDto, ContentRecipeRevisionDto, EditArticleDto, EditRecipeDto, ImportImageDto, SetArticlePublicationDto,
} from './content-api.dto';
import { actionsSchema } from './content-api.openapi';

function pageOf<T>(rows: T[], { offset, limit }: ContentPageDto) {
  return {
    items: rows.slice(0, limit),
    nextOffset: rows.length > limit ? offset + limit : null,
  };
}

@ApiExcludeController()
@Controller('content/v1')
export class ContentApiSchemaController {
  @Get('openapi.json')
  schema() { return actionsSchema; }
}

@ApiExcludeController()
@Controller('content/v1')
@UseGuards(ContentKeyGuard)
export class ContentApiController {
  constructor(
    private readonly articles: ArticlesService,
    private readonly recipes: RecipesService,
    private readonly storage: StorageService,
  ) {}

  @Get('articles')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('articles:read')
  async listArticles(@Query() page: ContentPageDto) {
    const rows = await this.articles.adminList(true, { offset: page.offset, limit: page.limit + 1 });
    return pageOf(rows, page);
  }

  @Get('articles/:id')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('articles:read')
  getArticle(@Param('id') id: string) { return this.articles.adminOne(id); }

  @Post('articles')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('articles:create')
  createArticle(@Body() dto: CreateArticleDto, @Req() request: ContentRequest) {
    return this.articles.create(dto, request.contentOwnerId!);
  }

  @Patch('articles/:id')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('articles:edit')
  editArticle(@Param('id') id: string, @Body() dto: EditArticleDto, @Req() request: ContentRequest) {
    return this.articles.update(id, dto.changes, request.contentOwnerId!, JSON.stringify(dto.expectedUpdatedAt));
  }

  @Patch('articles/:id/status')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('articles:publish')
  setArticlePublication(@Param('id') id: string, @Body() dto: SetArticlePublicationDto, @Req() request: ContentRequest) {
    return this.articles.status(id, dto.status, request.contentOwnerId!, JSON.stringify(dto.expectedUpdatedAt));
  }

  @Get('recipes')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:read')
  async listRecipes(@Query() page: ContentPageDto) {
    const rows = await this.recipes.adminList();
    return pageOf(rows.slice(page.offset, page.offset + page.limit + 1), page);
  }

  @Get('recipes/:slug')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:read')
  getRecipe(@Param('slug') slug: string) { return this.recipes.adminOne(slug); }

  @Post('recipes')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:create')
  createRecipe(@Body() dto: CreateRecipeDto) { return this.recipes.create(dto); }

  @Put('recipes/:slug')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:edit')
  editRecipe(@Param('slug') slug: string, @Body() dto: EditRecipeDto) {
    return this.recipes.saveDraft(slug, dto);
  }

  @Post('recipes/:slug/publish')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:publish')
  publishRecipe(@Param('slug') slug: string, @Body() dto: ContentRecipeRevisionDto) {
    return this.recipes.publish(slug, dto.expectedRevision);
  }

  @Post('recipes/:slug/unpublish')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('recipes:publish')
  unpublishRecipe(@Param('slug') slug: string, @Body() dto: ContentRecipeRevisionDto) {
    return this.recipes.unpublish(slug, dto.expectedRevision);
  }

  @Post('images')
  @Header('Cache-Control', 'no-store')
  @RequireContentScope('images:upload')
  async importImage(@Body() dto: ImportImageDto, @Req() request: ContentRequest) {
    const [ref] = dto.openaiFileIdRefs;
    const buffer = await downloadChatGptImage(ref.download_link);
    const { key, url, mimeType, size, width, height } = await this.storage.uploadEditorialImage(
      buffer, ref.name, ref.mime_type, request.contentOwnerId!, dto.description,
    );
    return { key, url, mimeType, size, width, height };
  }
}
