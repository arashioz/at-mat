import { SetMetadata } from '@nestjs/common';

export const CONTENT_SCOPES = [
  'articles:read', 'articles:create', 'articles:edit', 'articles:publish',
  'recipes:read', 'recipes:create', 'recipes:edit', 'recipes:publish',
  'images:upload',
] as const;

export type ContentScope = (typeof CONTENT_SCOPES)[number];
export const CONTENT_SCOPE = 'content-api:scope';
export const RequireContentScope = (scope: ContentScope) => SetMetadata(CONTENT_SCOPE, scope);
