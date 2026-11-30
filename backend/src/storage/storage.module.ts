import { Module } from '@nestjs/common';
import { ContentKeysModule } from '../content-keys/content-keys.module';
import { UsersModule } from '../users/users.module';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [UsersModule, ContentKeysModule],
  controllers: [StorageController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
