# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Use GitHub's private vulnerability reporting:
**https://github.com/wickedyoda/Glinet-Reddit-tracking/security/advisories/new**

Include the affected area (server code, workflow, Docker setup), a short
reproduction, and the potential impact. You can expect an initial response
within a few days.

## Scope

This repository is the Devvit app `glinet-tracking`, which syncs the
r/GlInet wiki from `github.com/wickedyoda/glinet-wiki`. It holds no Reddit
API secrets: the Devvit CLI auth token lives only on the operator's machine
(`~/.devvit`, never committed).

## Automated checks

Every pull request and push to `main` runs:

- typecheck, lint, unit tests, build (`verify`)
- `npm audit --audit-level=high` (`npm-audit`)
- gitleaks secret scanning (`gitleaks`)
- CodeQL analysis (`CodeQL`)
- dependency review on pull requests (`dependency-review`)
- OpenSSF Scorecard on pushes to `main` and weekly (`Scorecard`)
- Dependabot for npm and GitHub Actions
- on `main`: `build-image` waits for every check on the commit, builds the
  Docker image, scans it with Trivy (SARIF to code scanning; fails on unfixed
  CRITICAL), and only then pushes to `ghcr.io/wickedyoda/glinet-reddit-tracking`
