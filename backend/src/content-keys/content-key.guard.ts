import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { UserDocument } from '../users/schemas/user.schema';
import { CONTENT_SCOPE, ContentScope } from './content-scopes';
import { ContentKeysService } from './content-keys.service';

export type ContentRequest = Request & { contentOwnerId?: string; user?: UserDocument };

@Injectable()
export class ContentKeyGuard implements CanActivate {
  constructor(private readonly keys: ContentKeysService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext) {
    const scope = this.reflector.get<ContentScope>(CONTENT_SCOPE, context.getHandler());
    if (!scope) throw new ForbiddenException();
    const request = context.switchToHttp().getRequest<ContentRequest>();
    request.contentOwnerId = await this.keys.authenticate(request.headers.authorization, scope);
    return true;
  }
}

@Injectable()
export class ImageUploadAuthGuard implements CanActivate {
  constructor(
    private readonly contentKey: ContentKeyGuard,
    private readonly jwt: JwtAuthGuard,
    private readonly roles: RolesGuard,
  ) {}

  async canActivate(context: ExecutionContext) {
    const { authorization } = context.switchToHttp().getRequest<ContentRequest>().headers;
    if (/^Bearer atmat_/i.test(authorization ?? '')) return this.contentKey.canActivate(context);
    return (await this.jwt.canActivate(context)) && this.roles.canActivate(context);
  }
}
