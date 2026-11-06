# Isolated staging readiness

Prepared 2026-11-06 from `f2156fa6bb92016eb455b7fc1c6abf6de5ef40a8`.
This is a local configuration proposal, not a deployed environment or an approval.
Existing production `render.yaml`, cloud settings and Auth callbacks are unchanged.

## Corrected startup dependency

`apps/api/deploy_start.py` now accepts a manual-only configuration without AI provider
credentials or private photo storage. DB, exact allowed origins and valid Supabase
issuer/audience/JWKS configuration remain required. The launcher does not connect to
the DB, migrate, seed, contact AI or alter Auth. It starts one existing API worker.

No new feature switches were added. With every AI model/key blank, assistant disabled
and fallback disabled, draft adapters return the existing `503 AI_UNAVAILABLE`; the
manual workflow remains available. Photo operations return `503 STORAGE_UNAVAILABLE`
without a key and bucket. These are unavailable features, not successful simulations.

Optional configuration remains strict: supplying either part of a provider or storage
group requires its complete configuration. Explicit assistant/fallback enablement
requires the relevant provider fields. Leaving a model name while omitting its key
is a configuration error; clear both for manual-only staging. Existing production
configuration with AI and photos configured remains accepted.

## Owner decisions required before provisioning

1. Approve a separate hosting service/project, candidate branch/SHA, HTTPS frontend
   origin, API origin and rollback owner. No existing deployment is reused by default.
2. Supply an isolated PostgreSQL database with distinct runtime and migrator roles.
   Runtime must have only the application privileges; approve migrations separately.
   Do not point the example at the shared demo/production database.
3. Approve the isolated Supabase Auth project, exact issuer/audience and public frontend
   key. Secrets remain only in the server secret store, never `VITE_*` or Git.
4. Set `ALLOWED_ORIGINS` to a JSON array of exact approved HTTPS frontend origins.
   Do not use `*`, production origins for unrelated staging, paths or credentials.
5. Approve the exact registration callback and email acceptance account. Frontend
   currently pins `https://qadamx-taraz.pages.dev/auth/callback`; another hosted origin
   intentionally cannot enable registration just by adding a VITE variable. This needs
   a separately reviewed exact-origin change and Supabase allowlist approval.
6. Keep AI keys/models unset, `ASSISTANT_ENABLED=false`, `AI_FALLBACK_OPENAI=false`
   until a provider/model/budget/privacy approval exists. Optional AI must not block
   manual bookkeeping. The staging template uses `LIVESTOCK_DEMO_MODE=false` to avoid
   presenting seeded livestock as live production content.

[`render.staging.example.yaml`](render.staging.example.yaml) is an inert example:
autodeploy is off and its branch placeholder must be replaced after owner approval.
It contains no provisioned database, credentials, approved domain or deployment claim.
Free-plan cold-start availability must be accepted by the owner or a separate paid
plan approved; a plan change is not performed here.

## Required acceptance gates after approved deployment

- Record the actual deployed frontend/backend SHA and API version; a public SPA route
  returning HTTP 200 does not prove that its feature or backend exists.
- `/api/v1/health` is **liveness only**. Verify runtime DB connectivity and expected
  migration head privately with the owner; do not publish DSNs, SQL or privilege dumps.
- Verify real test-account JWT, `/me`, allowed and foreign origins, membership isolation
  and consented isolated writes through the UI. No real acceptance was run here.
- Confirm manual-only API stays usable while AI/photos return their documented 503s.
- Verify login, logout, registration/callback on the owner-approved HTTPS origin.
- Check physically available devices and microphone permissions separately. Desktop
  emulation or successful build is not physical-device acceptance.

No Render, Vercel, Supabase or Cloudflare management connector is available in this
session; unrelated Sites tools do not establish rights over this project. Provisioning,
DB credentials/migrations, exact callback approval and live Auth/AI remain owner gates.

## Offline verification

From `apps/api`, with the existing Python 3.12 environment:

```powershell
python -m pytest tests/test_deploy_start.py -q
python -m ruff check deploy_start.py tests/test_deploy_start.py
python -m ruff format --check deploy_start.py tests/test_deploy_start.py
```

The tests use synthetic configuration and stub server startup. They cover optional
feature absence, partial configuration rejection, mandatory DB/Auth/CORS, port bounds,
redacted diagnostics and existing fail-closed adapter behavior. They do not exercise
cloud services, perform paid provider requests or modify any database.

Actual local result: **27 passed**; Ruff check and format check passed (2026-11-06).
Existing pure staging/readiness checks: **58 passed, 2 deselected** with a workspace
`--basetemp` and
`-k 'not frozen_acceptance_rehearsal_has_no_network and not unavailable_jwks_is_503_not_authentication_bypass'`.
The two existing socket/event-loop cases were not completed in this restricted Windows
run; the initial broader run also encountered default temp-directory permission errors.
These limitations are not successful live acceptance. The existing FastAPI/Starlette
test-client deprecation warning remains.

## Public read-only observation, 2026-11-06

At 12:54 UTC, `https://qadamx-taraz.pages.dev/` and `/register` served the HTTPS SPA
(HTTP 200); this alone does not verify registration. An unauthenticated
`https://qadamx-taraz.onrender.com/api/v1/me` returned `401 AUTH_REQUIRED`.

At 13:01 UTC, the Render `/api/v1/health` returned 200 with status `ok`, following an
earlier 40-second timeout. `/openapi.json` returned **0.7.2**, with GET-only
`/api/v1/businesses` and no research paths; the local candidate is API **0.8.0**.
The deployed service therefore does not establish acceptance of current features.
OPTIONS `/api/v1/me` allowed the exact Pages origin (200 with matching allow-origin)
and rejected `https://audit-origin.invalid` (400 without allow-origin).

No cloud settings, live user account, financial operation, email, microphone or paid
AI request was exercised. Public liveness/CORS findings do not prove DB privileges,
correct migrations, cross-tenant isolation or a working new deployment.
