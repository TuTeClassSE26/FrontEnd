# syntax=docker/dockerfile:1
# Build trên Debian (glibc), không dùng Alpine (musl).
# Vite 8 minify CSS bằng lightningcss native; lockfile tạo trên Windows
# không kéo được binary musl → Docker Alpine lỗi "Cannot find module lightningcss.*.node".
FROM node:22-bookworm-slim AS ci

WORKDIR /app

COPY package.json package-lock.json ./
# Cache mount giữ ~/.npm giữa các lần build (Jenkins/máy local); trên GitHub Actions
# layer này được tái sử dụng qua cache gha khi package-lock.json không đổi.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

COPY . .

FROM ci AS build

# Vite embeds public configuration at build time.
ARG VITE_API_BASE_URL=http://localhost:8080
ARG VITE_SIGNALR_URL=http://localhost:8080
ARG VITE_GOOGLE_CLIENT_ID=
ARG VITE_EXAM_MAX_UPLOAD_MB=50
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SIGNALR_URL=$VITE_SIGNALR_URL \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_EXAM_MAX_UPLOAD_MB=$VITE_EXAM_MAX_UPLOAD_MB

RUN npm run build

FROM nginx:1.27-alpine AS production

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://localhost/healthz || exit 1
