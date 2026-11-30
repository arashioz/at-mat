import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecipeComment, RecipeCommentSchema } from '../recipes/schemas/recipe-comment.schema';
import { RecipesModule } from '../recipes/recipes.module';
import { ArticlesModule } from '../articles/articles.module';
import { UsersModule } from '../users/users.module';
import { KitchenModule } from '../kitchen/kitchen.module';
import { CaptchaModule } from '../common/captcha/captcha.module';
import { AdminCommentsController, LegacyRecipeCommentsController, PublicCommentsController } from './comments.controller';
import { CommentsService } from './comments.service';
@Module({ imports: [MongooseModule.forFeature([{ name: RecipeComment.name, schema: RecipeCommentSchema }]), RecipesModule, ArticlesModule, UsersModule, KitchenModule, CaptchaModule], controllers: [PublicCommentsController, LegacyRecipeCommentsController, AdminCommentsController], providers: [CommentsService, PublicCommentsController], exports: [CommentsService] })
export class CommentsModule {}
