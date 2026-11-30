import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { SalesOutletsController } from './sales-outlets.controller';
import { SalesOutletsService } from './sales-outlets.service';
import { SalesOutlet, SalesOutletSchema } from './schemas/sales-outlet.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: SalesOutlet.name, schema: SalesOutletSchema }]), UsersModule],
  controllers: [SalesOutletsController],
  providers: [SalesOutletsService],
  exports: [SalesOutletsService],
})
export class SalesOutletsModule {}
