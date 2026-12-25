# syntax=docker/dockerfile:1
# Frontend app image: vite build → nginx static serve.
#   docker build -f infrastructure/docker/Dockerfile.app --build-arg APP=customer-web -t nexus/customer-web .
ARG APP=customer-web

FROM node:22-alpine AS build
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml* package.json ./
COPY packages ./packages
COPY apps ./${APP}
RUN pnpm install --frozen-lockfile=false --filter "@nexus/${APP}..."
RUN pnpm --filter "@nexus/${APP}^..." run build || true
RUN pnpm --filter "@nexus/${APP}" run build

FROM nginx:1.27-alpine AS runtime
COPY infrastructure/docker/nginx-spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/${APP}/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/ >/dev/null || exit 1
