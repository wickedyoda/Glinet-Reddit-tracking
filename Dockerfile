# Devvit CLI container for the wickedyoda-friday app.
# Build:  docker compose build
# Run:    docker compose run --rm devvit npx devvit publish --bump patch
FROM node:24-bookworm-slim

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
