# Admin panel (Next.js 14). Build context is the repository root; see compose.apps.yml.
# Next.js rewrites are fixed at build time, so the API URL is a build arg too.
FROM node:22-bookworm-slim

ARG ATMAT_API_URL=http://backend:3010/api
ARG ATMAT_MEDIA_URL=http://minio:9000/at-mat-assets
ARG NEXT_PUBLIC_API_URL=/api
ARG NEXT_PUBLIC_SITE_URL
ENV ATMAT_API_URL=${ATMAT_API_URL} \
    ATMAT_MEDIA_URL=${ATMAT_MEDIA_URL} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /app/admin-web

# npm ci runs before NODE_ENV is set so devDependencies (TypeScript, Tailwind) are installed.
COPY admin-web/package.json admin-web/package-lock.json ./
RUN npm ci

COPY --chown=node:node admin-web/ ./
# admin-web imports shared code, styles and fonts from the sibling web/ and backend/ trees:
# web/src/{features/editorial,features/brine,features/articles,styles,fonts} and
# backend/src/{common,recipes,admin-assistant/assistant.contract.ts,insights/insights.contract.ts,kitchen/kitchen.types.ts}.
# The context root is required for those relative imports.
COPY backend/src/common /app/backend/src/common
COPY backend/src/recipes/recipe.types.ts /app/backend/src/recipes/recipe.types.ts
COPY backend/src/recipes/recipe-publication.ts /app/backend/src/recipes/recipe-publication.ts
COPY backend/src/admin-assistant/assistant.contract.ts /app/backend/src/admin-assistant/assistant.contract.ts
COPY backend/src/insights/insights.contract.ts /app/backend/src/insights/insights.contract.ts
COPY backend/src/kitchen/kitchen.types.ts /app/backend/src/kitchen/kitchen.types.ts
COPY web/src /app/web/src

# Build as the runtime user so .next is writable without copying up the dependency layer.
RUN chown node:node /app/admin-web
USER node
RUN npm run build

ENV NODE_ENV=production

EXPOSE 3001

CMD ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0", "--port", "3001"]
