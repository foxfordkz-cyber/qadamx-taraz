# Qadam core functional bug fixes — 2026-11-05

## CORE-AUTH-001 — P1 — indistinguishable login failures

- Page: `/login`, both RU and KZ.
- Reproduce on baseline `8f5958bb0d7968730a37c87534c60d1fb5229c52`: submit credentials while Supabase returns `invalid_credentials`; repeat with failed network transport or HTTP 503.
- Expected: distinguish credentials, offline/connection failure and unavailable sign-in service; preserve fields, offer explicit retry and API diagnosis.
- Actual: `LoginPage` caught every rejection as a boolean and rendered the same `authError` text. No API health diagnosis was available on this screen.
- Cause: `apps/web/src/app/pages.tsx`, catch block discarded the error category.
- Fix: `login-errors.ts` classifies safe SDK codes/status/name without exposing raw errors. RU/KZ texts distinguish credentials, offline connection, unavailable service, unconfirmed email and throttling. Existing expired-session notice remains separate. Existing submit lock and explicit sign-in retry remain intact.
- Health: an explicit read-only request to configured `/api/v1/health`, five-second abort, no credentials or redirect following. A response must be successful JSON with `status: ok`. The UI explicitly says this is liveness, not proof of working DB/authentication. This check does not grant access or gate sign-in.
- Scope: no AuthProvider, JWT, ledger, database schema, AI adapter, OpenAPI or generated client changes.
- Regression: `src/test/login-errors.test.ts` and RU/KZ real-browser cases in `e2e/core-audit.acceptance.ts`. Test execution results are recorded in `QADAM_FUNCTIONAL_AUDIT.md`.

## Product gaps, not invented bugs

- Customer editing: **NOT IMPLEMENTED**. Current customer API exposes list/create and creation-result recovery; no customer update endpoint. Do not show fictitious saved edits or introduce an unapproved cross-client API in this audit.
- Live model interpretation, physical microphones and real Supabase service acceptance: **NOT VERIFIED** in this offline isolated audit. Canned model output is not evidence of live model quality.

## Test environment incidents

- An initial frontend invocation ran before `npm ci` completed; Vitest/Prettier binaries were unavailable. No product tests executed in that invocation.
- The first browser invocation exceeded the inherited 60-second server startup timeout while other suites were active. No browser scenario passed in that invocation. Preserve its log; rerun with isolated scheduling before claiming acceptance.


## Retest outcome

CORE-AUTH-001: **FIXED / verified**. 12 classifier/health unit cases and two RU/KZ
browser cases passed. Browser coverage uses the actual Supabase SDK with explicit
transport fault injection, then the real isolated API/local issuer for successful
login. No real Supabase outage or live credentials were used. Error styling for
failed health and clearing stale health during retry were checked in the final UI run.

No new reproducible P0 was found. Initial backend lock-event timeout passed unchanged
on rerun; frontend import/test timeouts passed separately. See the full audit for
exact per-run counts instead of describing the initial runs as clean.
