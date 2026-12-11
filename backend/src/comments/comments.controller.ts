import { Body, Controller, Get, Header, Headers, Param, Patch, Post, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UserDocument } from '../users/schemas/user.schema';
import { CaptchaService } from '../common/captcha/captcha.service';
import { KitchenAuthService } from '../kitchen/kitchen-auth.service';
import { RecipeCommentsQueryDto } from '../recipes/dto/recipe-comment.dto';
import { AdminCommentsQueryDto, CommentTargetDto, CreateCommentDto, ModerateCommentDto } from './comments.dto';
import { CommentsService } from './comments.service';

@Controller('public/comments')
export class PublicCommentsController {
  constructor(private comments: CommentsService, private auth: KitchenAuthService, private captcha: CaptchaService) {}
  @Get() @Header('Cache-Control', 'no-store') list(@Query() query: CommentTargetDto) { return this.comments.listPublic(query); }
  @Post() async submit(@Query() query: CommentTargetDto, @Body() dto: CreateCommentDto, @Headers('authorization') header: string | undefined, @Req() req: Request) {
    await this.auth.rate(`comment-ip:${req.ip}`, 100);
    const member = await this.auth.optional(header);
    if (!member || member.guest) throw new UnauthorizedException('برای ثبت دیدگاه وارد حسابت شو.');
    await this.auth.rate(`comment-member:${member._id}`, 12, 3600);
    this.captcha.verify(dto.captchaToken, dto.captchaAnswer);
    return this.comments.submit(query, dto, member);
  }
}
// Existing recipe clients receive the same moderation rules as the new shared form.
@Controller('public/recipes/:slug/comments')
export class LegacyRecipeCommentsController {
  constructor(private controller: PublicCommentsController) {}
  @Get() @Header('Cache-Control', 'no-store') list(@Param('slug') slug: string, @Query() query: RecipeCommentsQueryDto) { return this.controller.list({ kind: 'recipe', slug, ...query }); }
  @Post() submit(@Param('slug') slug: string, @Body() dto: CreateCommentDto, @Headers('authorization') header: string | undefined, @Req() req: Request) { return this.controller.submit({ kind: 'recipe', slug }, dto, header, req); }
}
@Controller('comments') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.ADMIN)
export class AdminCommentsController {
  constructor(private comments: CommentsService) {}
  @Get() @Header('Cache-Control', 'private, no-store') list(@Query() query: AdminCommentsQueryDto) { return this.comments.listAdmin(query); }
  @Patch(':id') moderate(@Param('id') id: string, @Body() dto: ModerateCommentDto, @CurrentUser() actor: UserDocument) { return this.comments.moderate(id, dto, actor._id.toString()); }
}
