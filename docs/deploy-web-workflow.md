# Manual web deploy (GitHub Actions → Cloudflare Pages)

Workflow: `.github/workflows/deploy-web.yml`, trigger `workflow_dispatch` only.
It runs `npm ci`, `npm run build:hosted` (validates public HTTPS settings, rejects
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
branch, type `deploy`, tick `production` only for the live site. Unticked creates a
preview deployment (`preview-<run number>`).

## Rollback

Cloudflare dashboard → Pages project → Deployments → pick the previous good
deployment → "Rollback to this deployment". No git change is needed.
