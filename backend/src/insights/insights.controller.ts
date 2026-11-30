import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserDocument } from '../users/schemas/user.schema';
import { INSIGHT_KEYS, InsightKey } from './insights.contract';
import { InsightsService } from './insights.service';
export class OverviewQueryDto { @IsOptional() @IsIn(INSIGHT_KEYS) section?: InsightKey; }
@Controller('admin/overview') @UseGuards(JwtAuthGuard)
export class InsightsController {
  constructor(private insights: InsightsService) {}
  @Get() @Header('Cache-Control', 'private, no-store')
  snapshot(@CurrentUser() user: UserDocument, @Query() query: OverviewQueryDto) { return this.insights.snapshot(user, query.section); }
}
