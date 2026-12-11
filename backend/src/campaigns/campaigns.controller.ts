import { Body, Controller, Get, Header, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { UserDocument } from '../users/schemas/user.schema';
import { CampaignListDto, CreateCampaignDto, UpdateCampaignDto } from './campaign.dto';
import { CampaignsService } from './campaigns.service';

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly service: CampaignsService) {}

  @Get() @Header('Cache-Control', 'no-store')
  list(@Query() query: CampaignListDto) { return this.service.list(query); }

  @Get(':id') @Header('Cache-Control', 'no-store')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @Post()
  create(@Body() dto: CreateCampaignDto, @CurrentUser() user: UserDocument) {
    return this.service.create(dto, user._id.toString());
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCampaignDto, @CurrentUser() user: UserDocument) {
    return this.service.update(id, dto, user._id.toString());
  }
}
