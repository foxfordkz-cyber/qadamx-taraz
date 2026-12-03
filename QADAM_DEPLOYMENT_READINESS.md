# Deployment readiness — NO-GO for public acceptance

Local implementation is not a deployment. No push, PR, merge, deploy, shared migration,
Supabase setting change or paid request was performed.

Use [isolated staging instructions](docs/deployment/ISOLATED_STAGING_READINESS.md) and the
inert [Render example](docs/deployment/render.staging.example.yaml). The existing production
`render.yaml` and deployment branches are unchanged. No management connection establishes
rights to this project's Render/Cloudflare/Vercel/Supabase resources in this session.

Owner must approve and provide:

1. Isolated managed PostgreSQL, separate migrator/runtime credentials, backup/restore
   policy and explicit permission to apply migrations through `0010_owner_onboarding`.
   Runtime must not be superuser/BYPASSRLS; approved policies/grants are required.
   [Runtime role instructions](docs/CROSS_DEVICE_RUNTIME_ROLE.md) include an inert
   SQL generator and a locally tested restricted-role lifecycle. Review the exact
   database and role before applying it; the generator never connects to a database.
2. Remote FastAPI service on the verified candidate SHA, process restart policy and HTTPS.
   Confirm runtime DB connectivity and migration head privately; `/health` is liveness,
   not DB readiness. Free-plan cold starts remain an availability constraint.
3. Supabase project and real test account/email confirmation acceptance. Current frontend
   callback is exactly `https://qadamx-taraz.pages.dev/auth/callback`. An alternative staging
   origin needs a separately reviewed exact callback and Supabase allowlist; no wildcard.
4. Frontend built with the reachable HTTPS `VITE_API_BASE_URL` ending `/api/v1`, approved
   Supabase URL/public publishable key, and exact origin in backend `ALLOWED_ORIGINS`.
   Server credentials must never enter `VITE_*`. Run `npm run build:hosted` in `apps/web`
   with approved public configuration; localhost is only for local isolated tests.
5. After deploy, record both SHAs; perform signup → confirmation → login → own shop →
   customer → ledger → logout/login in a separate browser and physical phone. Verify
   permissions, real email, persistence after restart, rollback and backups.
6. Live AI is optional and separately gated by provider keys, data-processing policy and
   explicit budget. Manual bookkeeping must work during provider absence/outage.

The public API currently reports 0.7.2 and cannot accept the candidate's complete feature
set. Until these gates pass, public cross-device self-service remains **NO-GO**. No claim
that an end user needs local developer tools: the local harness is only a test environment,
not the proposed hosting solution.
