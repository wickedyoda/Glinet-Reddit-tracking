# Devvit CLI container for the glinet-tracking app.
# Build:  docker compose build
# Run:    docker compose run --rm devvit npx devvit publish --bump patch
# Base image pinned by digest (Docker Hub mutable tag node:24-bookworm-slim as of
# 2026-12-26). Update the digest deliberately; dependabot/docker will open PRs.
FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

ENV DEBIAN_FRONTEND=noninteractive

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit

COPY . .

# Typecheck, lint, unit tests and bundle once so the image is ready to upload.
RUN npm run test:types && npm run lint && npm run test:unit && npm run build

CMD ["npx", "devvit", "--help"]
