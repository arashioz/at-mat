import { Body, Controller, Get, Header, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PageDto } from '../common/dto/page.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { AssistantCreateDto, AssistantSendDto } from './assistant.dto';
import { AdminAssistantService } from './assistant.service';
@Controller('admin-assistant') @UseGuards(JwtAuthGuard)
export class AdminAssistantController {
  constructor(private assistant: AdminAssistantService) {}
  @Get('capabilities') @Header('Cache-Control', 'private, no-store') capabilities(@CurrentUser() user: UserDocument) { return this.assistant.capabilities(user); }
  @Get('conversations') @Header('Cache-Control', 'private, no-store') list(@CurrentUser() user: UserDocument, @Query() query: PageDto) { return this.assistant.list(user, query.page); }
  @Post('conversations') @Header('Cache-Control', 'private, no-store') create(@CurrentUser() user: UserDocument, @Body() dto: AssistantCreateDto) { return this.assistant.create(user, dto); }
  @Get('conversations/:id') @Header('Cache-Control', 'private, no-store') get(@CurrentUser() user: UserDocument, @Param('id') id: string) { return this.assistant.get(user, id); }
  @Post('conversations/:id/messages') @Header('Cache-Control', 'private, no-store') send(@CurrentUser() user: UserDocument, @Param('id') id: string, @Body() dto: AssistantSendDto) { return this.assistant.send(user, id, dto); }
}
