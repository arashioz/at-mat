import { Body, Controller, Delete, Get, Header, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { UserDocument } from '../users/schemas/user.schema';
import { CreateContentKeyDto } from './create-content-key.dto';
import { ContentKeysService } from './content-keys.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('settings/content-keys')
export class ContentKeysController {
  constructor(private readonly keys: ContentKeysService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@CurrentUser() user: UserDocument) {
    return this.keys.list(user._id);
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  create(@CurrentUser() user: UserDocument, @Body() dto: CreateContentKeyDto) {
    return this.keys.create(user._id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  revoke(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    return this.keys.revoke(user._id, id);
  }
}
