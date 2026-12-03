# Manual web deploy (GitHub Actions → Cloudflare Pages)

Workflow: `.github/workflows/deploy-web.yml`, trigger `workflow_dispatch` only.
It runs `npm ci`, `check:api`, `typecheck`, `lint`, `npm test` (any failure stops the
run before the build), then `npm run build:hosted` (validates public HTTPS settings, rejects
server keys) and Direct Upload through `wrangler pages deploy dist`.
A git push does not deploy. This workflow was **not run** by its author: no secrets
are configured from the development session.

## What to add in GitHub (Settings → Secrets and variables → Actions)

| Kind | Name | Value |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Cloudflare API token with **Cloudflare Pages: Edit** on this account only |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id |
| Variable | `CLOUDFLARE_PAGES_PROJECT` | Pages project name (the `<name>` in `<name>.pages.dev`) |
| Variable | `CLOUDFLARE_PAGES_PRODUCTION_BRANCH` | the Pages project's production branch name |
| Variable | `VITE_API_BASE_URL` | `https://<api-host>/api/v1` |
| Variable | `VITE_SUPABASE_URL` | Supabase project URL |
| Variable | `VITE_SUPABASE_PUBLISHABLE_KEY` | public `sb_publishable_…` key only |
| Variable | `VITE_ASSISTANT_ENABLED` | `true` only if the API has `ASSISTANT_ENABLED=true` |

Also create the GitHub **Environment** `cloudflare-pages` (Settings → Environments)
and add yourself as a required reviewer: every run then needs a second click.

## Run

Actions → "Deploy web to Cloudflare Pages (manual)" → Run workflow → choose the
branch, type `deploy`, tick `production` only for the live site. **Production runs
only from `main`**: from any other branch the run fails at its first step; use a
preview there. Unticked creates a
preview deployment (`preview-<run number>`).

## Rollback

Cloudflare dashboard → Pages project → Deployments → pick the previous good
deployment → "Rollback to this deployment". No git change is needed.

## Release order: migration 0009 first

The research code (API routes, `0009_research_feedback`, `/seller/research` page) is in
`main` but **not released**. Neither the API (Render) nor the web (Cloudflare Pages) may
go to production until migration `0009_research_feedback` exists in the shared
database:

1. Backup of the shared database and a checked restore (captain, separate rollout).
2. Apply `0009` to the shared database (never from a development session).
3. Deploy the API from `deploy/permanent-062`, then check `/api/v1/health` and a research route.
4. Only then run this workflow with `production` ticked.

Web before migration is unsafe: the page would call routes whose table does not exist.
API before migration is unsafe: the new routes would fail on the missing table.
Rollback of the web is the Pages rollback above; `0009` is additive, and its
downgrade removes only the feedback table (all stored answers), so do not downgrade
a database that already holds real answers.
