# syntax=docker/dockerfile:1.20
#
# Build context is the repository root:
#   docker build -f deploy/Dockerfile --target api .
#
# Targets: api, web, migrate. See docs/TECHNICAL-DESIGN.md (Docker section).

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    NX_DAEMON=false \
    CI=true

# Toolchain is only needed when better-sqlite3 has no prebuilt binary for the
# platform; it never reaches the runtime images.
FROM base AS toolchain
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# ---- all dependencies (dev included), cached on manifests only ----
FROM toolchain AS deps
COPY package.json package-lock.json ./
COPY --parents apps/*/package.json libs/*/package.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# ---- build api + web, and prune the api for production ----
FROM deps AS build
COPY . .
RUN npx nx build web && npx nx prune api

# ---- api production dependencies ----
FROM toolchain AS api-deps
COPY --from=build /app/apps/api/dist ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

# ---- api runtime ----
FROM base AS api
ENV NODE_ENV=production \
    API_PORT=3101 \
    DATABASE_URL=file:/data/phf.db
COPY --from=api-deps --chown=node:node /app /app
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3101
CMD ["node", "main.js"]

# ---- web runtime (Next.js standalone) ----
FROM base AS web
ENV NODE_ENV=production \
    PORT=3100 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3100
CMD ["node", "apps/web/server.js"]

# ---- one-shot migration runner (needs the prisma CLI, a dev dependency) ----
# Runs before the api starts and exits, so the api stays the only runtime writer.
FROM deps AS migrate
ENV DATABASE_URL=file:/data/phf.db
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY libs/database/src/lib/sqlite-path.ts ./libs/database/src/lib/sqlite-path.ts
RUN mkdir /data && chown node:node /data
USER node
CMD ["npx", "prisma", "migrate", "deploy"]
