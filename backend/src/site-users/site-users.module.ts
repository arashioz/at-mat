import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { KitchenModule } from '../kitchen/kitchen.module';
import * as schemas from '../kitchen/kitchen.schema';
import { SiteUsersController } from './site-users.controller';
import { SiteUsersService } from './site-users.service';
@Module({
  imports: [UsersModule, KitchenModule, MongooseModule.forFeature([
    { name: schemas.KitchenMember.name, schema: schemas.KitchenMemberSchema },
    { name: schemas.KitchenSession.name, schema: schemas.KitchenSessionSchema },
    { name: schemas.KitchenConversation.name, schema: schemas.KitchenConversationSchema },
    { name: schemas.KitchenSavedRecipe.name, schema: schemas.KitchenSavedRecipeSchema },
    { name: schemas.KitchenFavorite.name, schema: schemas.KitchenFavoriteSchema },
  ])], controllers: [SiteUsersController], providers: [SiteUsersService], exports: [SiteUsersService],
})
export class SiteUsersModule {}
