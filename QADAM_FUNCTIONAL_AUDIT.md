# Qadam Business — functional audit and fixes

Date: 2026-11-05. Branch: `fix/qadam-core-functional-audit`.
Source: `8f5958bb0d7968730a37c87534c60d1fb5229c52` (Stage 14 candidate).
This is a local audit, not a deployment or live-provider acceptance.

## Baseline and isolation

Fresh fetch and GitHub reads found Draft PRs #100–103 open. The latest complete
candidate was #103 at the source above, based on #102 (`a42c72d7`), #101
(`55b39549`) and Research #100 (`1ece13a1`). `origin/main` (`2518b2e8`) does not
contain the whole candidate. No foreign branch was merged or rewritten.

Separate worktree: `work/qadam-core-functional-audit`. PostgreSQL 17.11 was
initialized specifically for this task at `tmp/core-audit/pgdata`, bound only to
`127.0.0.1:55443`. All database names are dedicated test names. Tests migrate and
reset only these isolated databases. Financial API and SQL are real; data is
synthetic. Local ES256/JWKS transport replaces the external identity service in
test harnesses only; production JWT validation and tenant checks are unchanged.

The browser harness runs installed Chrome, React/Vite on port 4313 and actual
FastAPI on port 8333. It rejects non-loopback browser requests. AI outputs are
explicit offline fixtures. No real provider, Supabase account, merchant record,
microphone or paid request is used.

## Functional map and scope

Nine areas: customers → sales → repayments/reversals → Dashboard/analytics →
AI extraction → assistant → Research/feedback → Auth errors → responsive UX.
[40 scenario groups and evidence layers](QADAM_REGRESSION_MATRIX.md).

Customer editing is **NOT IMPLEMENTED**, not a failing existing implementation.
There is no update contract. Existing creation supports idempotency and explicit
result recovery. Matching names must remain separate customers.

Research is experimental. Seven-day forecasts require at least 98 closed daily
observations; thirty-day forecasts require 144. The system reports insufficient
history instead of invented projections. MAE/RMSE belong to chronological held-out
evaluation; synthetic integration data does not establish merchant model accuracy.
Debt prioritization is `rules-v1`, not a trained default probability.

## Fix

One confirmed P1: login catch-all discarded the error class. Fixed RU/KZ messages,
explicit bounded API health check and manual retry. No AuthProvider/ledger/schema
change. Detailed reproduction and files: [bug report](QADAM_BUGFIX_REPORT.md).

## Execution record

All commands below refer to this worktree, not historical Stage 14 reports.
Raw logs/JUnit are under `tmp/core-audit/`.

| Check | Actual result |
|---|---|
| Locked backend dependencies | `uv sync --locked` succeeded |
| Frontend dependencies | `npm ci --no-audit --no-fund` succeeded |
| TypeScript | `npm run typecheck` passed |
| ESLint | `npm run lint` passed |
| API generated types | `npm run check:api` passed; no contract changes |
| Production build | `npm run build` passed; existing >500 kB chunk warning remains |
| Formatting | `npm run format:check` passed |
| New Python tests/harness lint | Ruff passed |
| Frontend full first run | 646 passed, 1 timed out, 4 skipped after a setup timeout; 2/48 files failed |
| Targeted frontend rerun | 19/19 passed (both affected files + new login regression file); threads pool, 20s test/60s hook limits |
| Backend full + PostgreSQL | 829 passed, 1 failed: lock-request event timed out at 10s; 0 skipped |
| PostgreSQL targeted rerun + new audit cases | 6/6 passed unchanged lock test + 4 Kazakh assistant cases + multiple/full repayment case |
| Browser real API/PostgreSQL | Complete run: 20 passed, 2 auth-fixture failures; corrected auth fixture rerun: 2/2 passed. All 22 distinct scenarios subsequently passed; not a single clean full run |

The first frontend run also reported fork-worker termination timeouts. Do not
describe it as an entirely clean run. The separate rerun passed the affected
assertions without production changes. Initial frontend startup before dependency
installation also failed to find test binaries; no tests ran in that invocation.

## Mandatory financial checkpoint

The browser scenario checks each step directly against SQL, uses an actual API
response and checks debt/history/analytics UI. The checkpoint must be evaluated
before subsequent independent test operations change the fixture database.

| Step | Sales ₸ | Receipts ₸ | Open debt ₸ |
|---|---:|---:|---:|
| Sale 3000, received 1000 | 3000 | 1000 | 2000 |
| Repayment 500 | 3000 | 1500 | 1500 |
| Reverse repayment | 3000 | 1000 | 2000 |
| Separate paid sale 1200 | 4200 | 2200 | 2000 |

Execution confirmed in the final browser run, including an explicit `/summary`
assertion, all three UI cards after reload and independent SQL. Evidence:
[API/SQL checkpoint](docs/qa/core-functional-audit/financial-checkpoint.json) and
[actual UI screenshot](docs/qa/core-functional-audit/core-financial-checkpoint.png).
Same-key replay, double click, lost response, account isolation and persisted
feedback reload also passed. These are synthetic test records, not live merchant results.

## Reproduction

Use a fresh empty local PostgreSQL test DB for each complete browser invocation.
The fixture intentionally rejects existing/non-empty DBs. Do not point any command
at a shared or production database. `TEST_DATABASE_URL` must differ from
`DATABASE_URL`; browser DB names must match `qadam_research_browser_*_test`.

```powershell
# From repository root; PostgreSQL executable location is installation-specific.
$env:TEST_DATABASE_URL='postgresql+psycopg://qadam_research@127.0.0.1:55443/qadam_core_full_test'
$env:DATABASE_URL='postgresql+psycopg://qadam_research@127.0.0.1:55443/qadam_core_unused'
$env:PYTHONUTF8='1'
cd apps/api
.venv/Scripts/python.exe -m pytest -q --tb=short
cd ../web
npm ci --no-audit --no-fund
npm run typecheck
npm run lint
npm run check:api
npm test -- --maxWorkers=1
npm run build
npm run format:check
$env:RESEARCH_TEST_DATABASE_URL='postgresql+psycopg://qadam_research@127.0.0.1:55443/qadam_research_browser_NEW_test'
npx playwright test -c e2e/core-audit.playwright.config.ts
```

Run heavy suites sequentially on this host. The audit browser config allows
180 seconds for local server startup; scenario assertions have not been weakened.
Never deploy `tests/*browser_server.py`; these are synthetic local harnesses.

## Readiness limitations

- Live Supabase login/expired-token service behavior and external provider quality
  remain NOT VERIFIED. SDK failures and JWT/tenant authorization are tested locally.
- Physical microphone/Android/iPhone, real merchant histories and real user
  acceptance remain NOT VERIFIED in this task.
- Customer editing is NOT IMPLEMENTED. Any future endpoint needs an agreed contract
  and tenant/concurrency regression coverage for all clients.
- Large frontend/3D chunks remain a performance concern; passing local layouts
  does not establish low-end mobile performance.
- Forecast/debt research remains experimental. A seeded dataset cannot establish
  forecasting value or default probability for actual entrepreneurs.
- No push, PR creation, merge, deployment, shared database operation or paid AI call.

The final acceptance status must include any unresolved failures below; this audit
does not label the product production-ready solely from a test count.


## Final acceptance and evidence

- Nine functional areas, 40 scenario groups: 39 covered by passing checks at the layers specified in the matrix; customer editing is NOT IMPLEMENTED. This does not imply every page was manually exercised at every width.
- One confirmed production bug found (P1 CORE-AUTH-001), one fixed. No reproducible P0 financial corruption or isolation failure was found in the tested environment. No confirmed unfixed P0/P1/P2 bug remains from these runs; product gaps and unverified release conditions remain below.
- Across the recorded runs, all **835 distinct backend cases** passed, including **216 PostgreSQL cases** (verified collection: 216/835). The full first run was 829/830; the unchanged timed-out locking test and five new cases passed in the 6-case supplemental run. No backend case was skipped.
- Across the full run and targeted rerun, all **651 distinct frontend cases** passed. The initial full run was NOT green: 646 passed, one timeout, four skipped due to setup timeout. The 19-case rerun includes all five affected cases plus login regressions; no remaining skipped case.
- All **22 distinct browser cases** passed across the complete run and corrected two-case auth repeat. The complete run itself reported 20 passed / 2 failed. Both failures were in the new synthetic Supabase response: SDK access to `code` requires the version header to be exposed to browser JavaScript. Corrected fixture adds `x-supabase-api-version` plus `access-control-expose-headers`; the real SDK and production classifier are unchanged. Final auth repeat passed 2/2 after the last login UI edit.
- An earlier 22-case attempt was interrupted: nine scenarios had passed, two auth fixtures had failed, eleven did not complete. Its log is retained; it is not a full E2E result.
- Final build (which includes TypeScript), lint and formatting passed after the final UI changes. `/health` failure uses error styling and clears its previous result during an explicit retry.
- Four layout widths **360 / 390 / 768 / 1440**, RU/KZ, Dashboard/Analytics/Sale/Research, no page-level overflow and 200% CSS font stress passed. Customer/debt/history flows have separate browser/API checks; this is not exhaustive physical-device acceptance.
- Chrome **156.0.8078.80** on Windows; 67 local screenshots accumulated. Nine selected current screenshots are preserved with SHA-256 hashes in [manifest](docs/qa/core-functional-audit/manifest.json). Auth RU/KZ and Research KZ 360 screenshots were visually inspected as well as checked by browser assertions.
- Final fetch confirmed the same `origin/main` and Stage 14 source. Working changes do not touch `apps/api/app`, contracts, production AuthProvider, financial modules or deployment configuration.

### Remaining priorities

- **P1 product gap, not regression:** customer editing needs an agreed API and cross-client implementation.
- **Release acceptance remains NOT VERIFIED:** actual Supabase service/callback, live model interpretation, physical microphones, actual merchant histories and business-value validation. Offline correct fixture output does not prove an AI model understands these questions.
- **P2 follow-up:** investigate existing large JavaScript/3D chunks on low-end hardware. Local test host had under 0.8 GB free RAM at times; timeout incidents require a stable CI run before release. No timeout assertions were weakened in product code.
- No merge/deploy/shared-DB action. Local branch only; no publication.

### Changed implementation and verification files

Production: `apps/web/src/app/pages.tsx`, `apps/web/src/app/login-errors.ts`,
`apps/web/src/shared/i18n/ru.ts`, `apps/web/src/shared/i18n/kk.ts`.

Tests: `apps/web/src/test/login-errors.test.ts`,
`apps/web/e2e/core-audit.acceptance.ts`, `apps/web/e2e/core-audit.playwright.config.ts`,
`apps/web/e2e/diploma.acceptance.ts`,
`apps/api/tests/core_audit_browser_server.py`,
`apps/api/tests/test_core_audit_assistant.py`, `apps/api/tests/test_core_audit_ledger.py`.

Documentation: these three root QADAM reports, appended seller-web handoff and
DECISIONS entry, and `docs/qa/core-functional-audit/` evidence. Frozen academic
validation datasets were not changed.

### Additional exact verification commands

```powershell
# apps/api, fresh isolated TEST_DATABASE_URL
.venv/Scripts/python.exe -m pytest -q tests/test_drafts.py::test_expiry_is_checked_after_waiting_for_business_lock tests/test_core_audit_assistant.py tests/test_core_audit_ledger.py --tb=short
# apps/web
npx vitest run src/test/mal-bazar.test.tsx src/test/dashboard-demo.test.tsx src/test/login-errors.test.ts --maxWorkers=1 --pool=threads --testTimeout=20000 --hookTimeout=60000
# To reproduce the corrected auth browser cases using the committed config:
# Set RESEARCH_TEST_DATABASE_URL to another NEW EMPTY isolated browser test DB.
npx playwright test -c e2e/core-audit.playwright.config.ts -g "login error"
```

The actual final auth repeat reused the audit's running loopback servers via a
local temporary config (`tmp/core-audit/auth-recheck.config.mts`); it only exercised
login/health, without financial writes. Its log is `auth-recheck-final.txt`.
A temporary `.ts` config failed ESM loading before execution; the `.mts` repeat
is the measured successful run. All failures and reruns are distinct from product bugs.
