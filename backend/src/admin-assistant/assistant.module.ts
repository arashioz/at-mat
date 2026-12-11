import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { FeaturesModule } from '../features/features.module';
import { InsightsModule } from '../insights/insights.module';
import { KitchenModule } from '../kitchen/kitchen.module';
import { ProductsModule } from '../products/products.module';
import { SiteUsersModule } from '../site-users/site-users.module';
import { CommentsModule } from '../comments/comments.module';
import { SalesOutletsModule } from '../sales-outlets/sales-outlets.module';
import { CustomersModule } from '../customers/customers.module';
import { CollaborationModule } from '../collaboration/collaboration.module';
import { ArticlesModule } from '../articles/articles.module';
import { RecipesModule } from '../recipes/recipes.module';
import { StorageModule } from '../storage/storage.module';
import { BrandBookModule } from '../brand-book/brand-book.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { AdminAssistantConversation, AdminAssistantConversationSchema } from './assistant.schema';
import { AdminAssistantController } from './assistant.controller';
import { AdminAssistantService } from './assistant.service';
import { AssistantToolsService } from './assistant-tools.service';
@Module({ imports: [UsersModule, FeaturesModule, InsightsModule, KitchenModule, ProductsModule, SiteUsersModule, CommentsModule, SalesOutletsModule, CustomersModule, CollaborationModule, ArticlesModule, RecipesModule, StorageModule, BrandBookModule, CampaignsModule, MongooseModule.forFeature([{ name: AdminAssistantConversation.name, schema: AdminAssistantConversationSchema }])], controllers: [AdminAssistantController], providers: [AdminAssistantService, AssistantToolsService] })
export class AdminAssistantModule {}
