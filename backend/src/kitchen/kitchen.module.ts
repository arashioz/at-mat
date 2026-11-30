import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CaptchaModule } from '../common/captcha/captcha.module';
import { RecipesModule } from '../recipes/recipes.module';
import { KitchenController } from './kitchen.controller';
import { KitchenService } from './kitchen.service';
import { KitchenAgentService } from './kitchen-agent.service';
import { KitchenAuthService } from './kitchen-auth.service';
import * as schemas from './kitchen.schema';
@Module({
  imports: [RecipesModule, CaptchaModule, MongooseModule.forFeature([
    { name: schemas.KitchenMember.name, schema: schemas.KitchenMemberSchema },
    { name: schemas.KitchenSession.name, schema: schemas.KitchenSessionSchema },
    { name: schemas.KitchenConversation.name, schema: schemas.KitchenConversationSchema },
    { name: schemas.KitchenSavedRecipe.name, schema: schemas.KitchenSavedRecipeSchema },
    { name: schemas.KitchenLimit.name, schema: schemas.KitchenLimitSchema },
    { name: schemas.KitchenFavorite.name, schema: schemas.KitchenFavoriteSchema },
  ])],
  controllers: [KitchenController], providers: [KitchenService, KitchenAuthService, KitchenAgentService],
  exports: [KitchenAuthService, KitchenService],
})
export class KitchenModule {}
