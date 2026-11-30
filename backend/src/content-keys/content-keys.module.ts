import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { ContentKeyGuard, ImageUploadAuthGuard } from './content-key.guard';
import { ContentKey, ContentKeySchema } from './content-key.schema';
import { ContentKeysController } from './content-keys.controller';
import { ContentKeysService } from './content-keys.service';

@Module({
  imports: [UsersModule, MongooseModule.forFeature([{ name: ContentKey.name, schema: ContentKeySchema }])],
  controllers: [ContentKeysController],
  providers: [ContentKeysService, ContentKeyGuard, ImageUploadAuthGuard],
  exports: [ContentKeysService, ContentKeyGuard, ImageUploadAuthGuard],
})
export class ContentKeysModule {}
