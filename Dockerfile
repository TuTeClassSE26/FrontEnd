# syntax=docker/dockerfile:1
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite embeds public configuration at build time.
ARG VITE_API_BASE_URL=http://localhost:8080
ARG VITE_SIGNALR_URL=http://localhost:8080
ARG VITE_GOOGLE_CLIENT_ID=
ARG VITE_ENABLE_MOCKS=false
ARG VITE_EXAM_MAX_UPLOAD_MB=20
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SIGNALR_URL=$VITE_SIGNALR_URL \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_ENABLE_MOCKS=$VITE_ENABLE_MOCKS \
    VITE_EXAM_MAX_UPLOAD_MB=$VITE_EXAM_MAX_UPLOAD_MB

RUN npm run build

FROM nginx:1.27-alpine AS production

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://localhost/healthz || exit 1
