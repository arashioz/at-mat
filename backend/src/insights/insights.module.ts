import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { FeaturesModule } from '../features/features.module';
import { RecipesModule } from '../recipes/recipes.module';
import { StorageModule } from '../storage/storage.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { Article, ArticleSchema } from '../articles/schemas/article.schema';
import { RecipeComment, RecipeCommentSchema } from '../recipes/schemas/recipe-comment.schema';
import { KitchenMember, KitchenMemberSchema, KitchenConversation, KitchenConversationSchema, KitchenFavorite, KitchenFavoriteSchema } from '../kitchen/kitchen.schema';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { Customer, CustomerSchema } from '../customers/schemas/customer.schema';
import { SalesOutlet, SalesOutletSchema } from '../sales-outlets/schemas/sales-outlet.schema';
import { CollaborationRequest, CollaborationRequestSchema } from '../collaboration/collaboration.schema';
import { InsightsService } from './insights.service';
import { InsightsController } from './insights.controller';
@Module({ imports: [UsersModule, FeaturesModule, RecipesModule, StorageModule, CampaignsModule, MongooseModule.forFeature([
  { name: Article.name, schema: ArticleSchema }, { name: RecipeComment.name, schema: RecipeCommentSchema },
  { name: KitchenMember.name, schema: KitchenMemberSchema }, { name: KitchenConversation.name, schema: KitchenConversationSchema }, { name: KitchenFavorite.name, schema: KitchenFavoriteSchema },
  { name: Product.name, schema: ProductSchema }, { name: Customer.name, schema: CustomerSchema },
  { name: SalesOutlet.name, schema: SalesOutletSchema }, { name: CollaborationRequest.name, schema: CollaborationRequestSchema },
])], controllers: [InsightsController], providers: [InsightsService], exports: [InsightsService] })
export class InsightsModule {}
