import { Module } from '@nestjs/common';
import { ArticlesModule } from '../articles/articles.module';
import { ContentKeysModule } from '../content-keys/content-keys.module';
import { RecipesModule } from '../recipes/recipes.module';
import { StorageModule } from '../storage/storage.module';
import { ContentApiController, ContentApiSchemaController } from './content-api.controller';

@Module({
  imports: [ArticlesModule, ContentKeysModule, RecipesModule, StorageModule],
  controllers: [ContentApiController, ContentApiSchemaController],
})
export class ContentApiModule {}
