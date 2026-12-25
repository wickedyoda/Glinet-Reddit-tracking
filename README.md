# Glinet-Reddit-tracking — r/GlInet wiki sync (Devvit app)

Repo: `Glinet-Reddit-tracking` · Devvit app: `glinet-tracking`

A small [Devvit](https://developers.reddit.com/) app that keeps the **r/GlInet wiki**
in sync with [github.com/wickedyoda/glinet-wiki](https://github.com/wickedyoda/glinet-wiki).

It replaces the classic "script app + GitHub Actions" route: Reddit's self-service
API app creation is closed to new accounts, but a Devvit app gets the Reddit API
(including wiki read/write) with no client id/secret to manage.

## How it works

On a schedule (**hourly at :17**, `devvit.json` → `scheduler.tasks.wiki-sync`) and
on demand via the moderator menu item **Sync wiki from GitHub** (any post →
moderator actions), the app:

1. lists the `reddit-wiki/` directory of `wickedyoda/glinet-wiki@main` through the
   GitHub contents API,
2. fetches each raw markdown file,
3. reads the matching wiki page — `index.md` → page `index`, `<slug>.md` → page
   `index/<slug>` — using wiki **v2** when the subreddit has it enabled, otherwise **v1**,
4. creates or updates only pages whose content changed, with the reason
   `Sync from github.com/wickedyoda/glinet-wiki`.

Unchanged pages are skipped, so there is no wiki revision noise. A failure on one
page does not stop the rest; the menu action returns a toast summary
(`Wiki sync (v2 wiki, 2 updated, 1 created, 14 unchanged)`).

## Deploy with Docker

Prerequisites: Docker, plus a Devvit login token on the host in `~/.devvit`
(the `npm create devvit@latest …` scaffold saved one there; `npx devvit login`
writes the same file).

```bash
docker compose build

# 1) try it on a small test subreddit (playtest needs <200 members;
#    without a name it uses dev.subreddit or creates r/glinet-tracking_dev)
docker compose run --rm devvit npx devvit playtest

# 2) submit the app for review (unlisted by default, which is fine)
docker compose run --rm devvit npx devvit publish --bump patch

# 3) once approved, install it on r/GlInet, then stream logs if needed
docker compose run --rm devvit npx devvit install GlInet
docker compose run --rm devvit npx devvit logs GlInet
```

Later updates to the app:

```bash
docker compose run --rm devvit npm run deploy     # typecheck + lint + devvit upload
docker compose run --rm devvit npx devvit publish --bump patch
```

`docker-compose.yml` mounts `${HOME}/.devvit` into the container for the CLI auth
token — that file is a credential and is never part of this repo.

## Container image (GHCR)

On a push to `main`, after **every** check on the commit passes (`verify`,
`npm-audit`, `gitleaks`, `CodeQL`, `Scorecard`), CI builds the Docker image,
scans it with Trivy (HIGH/CRITICAL results go to code scanning; unfixed CRITICAL
findings fail the job) and pushes it to GitHub Container Registry:

- `ghcr.io/wickedyoda/glinet-reddit-tracking:latest`
- `ghcr.io/wickedyoda/glinet-reddit-tracking:sha-<full commit sha>`

```bash
docker pull ghcr.io/wickedyoda/glinet-reddit-tracking:latest
docker run --rm -v ~/.devvit:/root/.devvit ghcr.io/wickedyoda/glinet-reddit-tracking:latest \
  npx devvit list apps
# run a publish from a checkout mounted at /app
docker run --rm -v ~/.devvit:/root/.devvit -v "$PWD:/app" -w /app \
  --entrypoint npx ghcr.io/wickedyoda/glinet-reddit-tracking:latest devvit publish --bump patch
```

## Without Docker (local dev)

Node 24 is required (`npm run test:unit` uses `--experimental-strip-types`).

```bash
npm install
npm run test:types   # tsc --build
npm run lint         # eslint
npm run test:unit    # node --test
npm run build        # vite build -> dist/server/index.cjs
```

## Configuration

| What | Where |
|---|---|
| GitHub source (repo, branch, export dir, reason) | `src/core/wiki-sync.ts` constants |
| Sync schedule (cron, hourly at :17) | `devvit.json` → `scheduler.tasks.wiki-sync.cron` |
| Manual trigger (mod menu item on a post) | `devvit.json` → `menu.items` → `/internal/menu/sync-wiki` |
| Outbound HTTP allowlist | `devvit.json` → `permissions.http.domains` (`api.github.com`, `raw.githubusercontent.com`) |
| Reddit API permission | `devvit.json` → `permissions.reddit` |

## Repo layout

```
devvit.json              app config: menu item, scheduler task, permissions
src/index.ts             Hono server wiring
src/routes/menu.ts       POST /internal/menu/sync-wiki (moderator menu action)
src/routes/scheduler.ts  POST /internal/scheduler/wiki-sync (cron task)
src/routes/triggers.ts   POST /internal/triggers/on-app-install (install log)
src/core/wiki-sync.ts    the sync logic (GitHub fetch → wiki page diff/create/update)
src/core/wiki-sync.test.ts
Dockerfile / docker-compose.yml
```

## Notes

- The app name in `devvit.json` (`glinet-tracking`) must match the app registered
  on developers.reddit.com; the Devvit project token that links them is not stored here.
- Installing on r/GlInet requires a moderator with the `wiki` permission to install
  the published app (`devvit install GlInet`).
- v1 (old Reddit) and v2 (reddit.com / mobile) wikis are independent in Devvit; the
  sync targets v2 when `reddit.isWikiV2Enabled()` is true.
- `devvit publish` goes through Reddit review, so expect a delay between publish and
  being able to install on the real subreddit.
