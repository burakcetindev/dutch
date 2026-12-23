# syntax=docker/dockerfile:1
FROM node:24-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=dutch-npm,target=/root/.npm npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=cache,id=dutch-next,target=/app/.next/cache npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ARG LOCAL_UID=1001
ARG LOCAL_GID=1001
ENV NODE_ENV=production PORT=3000 NEXT_TELEMETRY_DISABLED=1 HOSTNAME="0.0.0.0"
RUN mkdir -p .next input docker-backup && chown -R ${LOCAL_UID}:${LOCAL_GID} /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/scripts/migrate.cjs ./scripts/migrate.cjs
COPY --from=builder /app/infra/init.sql ./infra/init.sql
COPY --from=builder /app/migrations ./migrations
USER ${LOCAL_UID}:${LOCAL_GID}
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate.cjs && exec node server.js"]
