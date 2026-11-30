import { Body, Controller, Get, Header, Param, Put, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PageDto } from '../common/dto/page.dto';
import { SiteUsersQueryDto, UpdateSiteUserDto } from './site-users.dto';
import { SiteUsersService } from './site-users.service';
@Controller('site-users') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.ADMIN)
export class SiteUsersController {
  constructor(private service: SiteUsersService) {}
  @Get() @Header('Cache-Control', 'private, no-store') list(@Query() query: SiteUsersQueryDto) { return this.service.list(query); }
  @Get(':id') @Header('Cache-Control', 'private, no-store') detail(@Param('id') id: string) { return this.service.detail(id); }
  @Put(':id') update(@Param('id') id: string, @Body() dto: UpdateSiteUserDto) { return this.service.update(id, dto); }
  @Get(':id/conversations') @Header('Cache-Control', 'private, no-store') history(@Param('id') id: string, @Query() query: PageDto) { return this.service.history(id, query.page); }
  @Get(':id/conversations/:conversationId') @Header('Cache-Control', 'private, no-store') conversation(@Param('id') id: string, @Param('conversationId') conversationId: string) { return this.service.conversation(id, conversationId); }
  @Get(':id/saved') @Header('Cache-Control', 'private, no-store') saved(@Param('id') id: string, @Query() query: PageDto) { return this.service.savedRecipes(id, query.page); }
  @Get(':id/favorites') @Header('Cache-Control', 'private, no-store') favorites(@Param('id') id: string, @Query() query: PageDto) { return this.service.favoriteRecipes(id, query.page); }
}
