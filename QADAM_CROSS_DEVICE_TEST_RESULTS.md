# Cross-device execution report — 2026-11-06–07

All database writes used this task's fresh loopback PostgreSQL cluster on **55444**.
No existing/shared database was migrated or reset. The API code is real FastAPI with
production JWT signature/issuer/audience and membership checks. The issuer, registration
confirmation and AI responses are explicit **synthetic local fixtures**, not Supabase,
email delivery, Gemini/OpenAI or merchant observations. Browser: installed Chrome
**157.0.8103.38**, Windows, independent contexts; physical devices **NOT VERIFIED**.

## Financial and persistence acceptance

[API + SQL checkpoint](docs/qa/cross-device/new-owner-checkpoint.json): new account,
zero memberships → private business → one owner → customer → sale3000/received1000 →
repayment500 → reversal → fully paid1200. Final **4200 KZT sales / 2200 receipts /
2000 debt**, exactly four ledger rows. Duplicate creation/operation requests reused
the original key and returned the original identity. Customer correction left SQL
ledger unchanged. Reload and a fresh context restored the same data. AccountB could
neither list the private business nor read/write its protected resources.

[Restart/restore evidence](docs/qa/cross-device/restart-restore.json): clean restart of
the task cluster, `pg_dump` and restore to a new disposable database; hashes and counts
of **16 tables** match, including the four operations and migration0010. Reproduction
reader: [verify-restore.py](docs/qa/cross-device/verify-restore.py). This does not verify
a managed-provider backup policy, production restart or disaster-recovery SLA.

## Recorded execution

| Check | Actual result |
|---|---|
| Locked Python/npm install | Passed after npm DNS/sandbox retry |
| Full pytest including PostgreSQL | **911 passed**, no skips, 760.09s |
| Final hardened runtime-role regression | **9 passed**, 3.81s, on a new isolated database |
| New owner/edit component regressions, initial | **12 passed**; subsequently extended with incorrect-field response case |
| Full Vitest initial integration run | 661 passed, 2 failed; final frozen-source rerun recorded below |
| Full Vitest final | **665 passed**, 49 files, 200.10s |
| New Chrome/API/SQL cross-device suite | **11 passed**, 5.1min |
| Strengthened loaded-screen RU/KZ matrix | **10 passed**, 7.1min |
| Existing full-flow Chrome/API/SQL regression, final | **22 passed**, 4.6min, no retries/skips in that run |
| TypeScript / build | Passed after correcting test-only role-query options |
| ESLint / Prettier / generated API check | Passed |
| Ruff / Python format / backend contract export | Passed |
| npm production audit | **0 findings** |
| npm full audit | **7 moderate**, 0 high/critical, development typescript-eslint/minimatch tree |

The loaded-screen matrix waits for actual customers/catalog/history/summary, charts
and metrics before checking overflow and capturing screenshots. It covers 360,390,768,
1366,1920px × RU/KZ, nine main pages, create/edit dialogs and Escape. An initial visual
review found loading-only screenshots; assertions were strengthened and all ten cases
rerun. This is EMULATED, not a physical keyboard, Safari or microphone result.

## Earlier failures and limits

- Restricted Windows temp-file rename prevented the first Vitest startup; it ran zero
  tests. The same local suite ran outside that restriction; no assertions changed.
- Initial TypeScript errors were unsupported `exact` options on Testing Library ByRole.
  Removing the unsupported option preserves its default exact string-name matching.
- Initial full Vitest ran before the final catalog integration was frozen. One catalog
  fixture/consumer mismatch and one 5-second assistant-test timeout were retained in logs.
  The final run below includes all final source/tests, with a documented execution timeout
  allowance for the memory-constrained host; no business assertion or scenario was removed.
- The next full Vitest run had **664 passed, 1 failed** (665 total, 280.94s): the first
  assistant cabinet exceeded Testing Library's one-second `findByText` deadline.
  Only that first-render wait was changed to five seconds; paid-request, Auth and
  correctness assertions remain intact. Its [original result](docs/qa/cross-device/vitest-before-wait-fix.xml)
  is retained alongside the final result below.
- The 6 November existing browser run was interrupted and produced no completed suite
  report. Artifacts show a RU login loading timeout and a financial unknown-result
  timeout. They are not counted as passes. On 7 November the unchanged browser tests
  ran against a new empty database: **all22 passed**, including both affected scenarios.
  The interruption also stopped the task PostgreSQL process; automatic local recovery
  completed, and a fresh read comparison still matched all16 tables and the financial
  checkpoint. This is not a managed-cloud recovery guarantee.
- Final evidence lint found an import/format issue in the new read-only restore script;
  formatting was corrected and both Ruff checks passed. Application behavior unchanged.
- Earlier role-test setup was refused because its reference database lacked the `_test`
  suffix. Two fresh disposable `_test` databases resolved that approval/safety issue.
- Existing Starlette/httpx deprecation and large 3D/application bundle warnings remain.
- No live AI, real Supabase signup/email, private hosted financial data, physical phone,
  hosted restart or production migration was tested. Public HTTP200 is not acceptance.

## Reproduction

From the repository root: `uv sync --locked --project apps/api --python 3.12`.
From `apps/web`: `npm ci`, `npm run generate:api`, `npm run check:api`,
`npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check`.

Create NEW EMPTY databases on a dedicated local cluster. The pytest database must end
`_test` and differ from `DATABASE_URL`; browser databases must be named
`qadam_research_browser_*_test` on loopback with an explicit port. Do not reuse a shared
database. Fixtures deliberately refuse nonempty targets.

```powershell
# apps/api; these names refer only to the task's isolated local cluster.
$env:DATABASE_URL='postgresql+psycopg://postgres@127.0.0.1:55444/cross_device_reference_test'
$env:TEST_DATABASE_URL='postgresql+psycopg://postgres@127.0.0.1:55444/cross_device_root_test'
.venv/Scripts/python.exe -m pytest -q --basetemp ../../tmp/cross-device/pytest-full
.venv/Scripts/python.exe -m ruff check .
.venv/Scripts/python.exe -m ruff format --check .
.venv/Scripts/python.exe -m app.export_contracts --check

# apps/web
npm test -- --maxWorkers=1 --testTimeout=15000 --hookTimeout=60000
$env:RESEARCH_TEST_DATABASE_URL='postgresql+psycopg://postgres@127.0.0.1:55444/qadam_research_browser_NEW_test'
npx playwright test -c e2e/cross-device.playwright.config.ts
# Use another NEW EMPTY DB before running the existing full-flow suite:
npx playwright test -c e2e/core-audit.playwright.config.ts
```

The synthetic signup form accepts an unused `@research.example.test` email with
`synthetic-local-only` as a local test password. These are not real credentials and
must never be used to claim live Supabase verification. Cross-device harness ports
are web4314/API8334; core regression uses4313/8333. Servers are test-only and are not
a public hosting solution.

Local raw logs: `tmp/cross-device/`; curated evidence: `docs/qa/cross-device/`.

## Final frozen-source execution

Implementation commit: `d4420fe6bc7d136b9f58bf737633840519491f78`. Final 7 November
execution: Vitest **665/665**, existing browser regression **22/22**, hardened runtime
role **9/9**. No skipped or failing case in those runs. The 911-case backend run was
performed before the last explicit-CONNECT tool change; all nine affected runtime
tests were rerun afterwards. No application backend code changed after that full run.

TypeScript, ESLint, Prettier, `check:api`, Ruff lint/format and backend contract export
were repeated after final edits and passed. The production build passed on 6 November;
subsequent changes were test waits/assertions, the inert runtime SQL generator and
documentation. No frontend application changes followed that build. Existing JSDOM
WebGL/canvas limitations, bundle-size and Starlette/httpx warnings remain recorded.

JUnit files and concise command logs are in [the evidence directory](docs/qa/cross-device/README.md).
The financial scenario and repeat loaded-layout matrix ran on 6 November (**11/11**
and **10/10**); the ten layout cases overlap, so these are not43 unique scenarios when
combined with the22-case regression. Earlier failures remain disclosed above.

**GO for local review; NO-GO for public cross-device acceptance.** No push, PR, merge,
deployment, shared migration or paid provider request was performed.
