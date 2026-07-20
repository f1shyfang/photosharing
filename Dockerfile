FROM node:22-bookworm-slim AS dependencies
WORKDIR /workspace
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/core/package.json packages/core/package.json
RUN pnpm install --frozen-lockfile

FROM dependencies AS build
COPY tsconfig.base.json ./
COPY apps apps
COPY packages packages
RUN pnpm build

FROM node:22-bookworm-slim AS runtime
WORKDIR /workspace
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY --from=build /workspace /workspace
COPY --from=build /workspace/apps/web/.next/static /workspace/apps/web/.next/standalone/apps/web/.next/static
EXPOSE 3000
CMD ["node", "apps/web/.next/standalone/apps/web/server.js"]
