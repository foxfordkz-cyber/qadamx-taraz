# Cross-device audit — 2026-11-06

## Source and boundaries

Worktree `work/qadam-cross-device-readiness`, branch `feature/qadam-cross-device-readiness`.
Base: `f2156fa6bb92016eb455b7fc1c6abf6de5ef40a8` (local functional fixes), preserving
Stage 14 `8f5958bb0d7968730a37c87534c60d1fb5229c52`. This keeps the integrated research,
AI validation, ledger, Auth and seller UI that are absent from the older public deployment.
No unrelated branch, shared database, deployment, paid AI or public account was modified.

Fresh fetch succeeded on 6 November and again on 7 November; remote main remained
`2518b2e80b8c8ef881063a968645382d61aeb37e`.
PRs #100–103 remained open Drafts with their existing stacked bases/heads; no merge or
retarget was performed. #103 head was `8f5958bb0d7968730a37c87534c60d1fb5229c52`.
These observations are not deployment evidence.

## Findings and disposition

| Priority | Finding | Disposition |
|---|---|---|
| P0 release | Public API 0.7.2 lacks candidate research/onboarding APIs | Hosted acceptance blocked pending owner-approved deployment |
| P1 | Registered user with no membership cannot create their own business | Added atomic private owner onboarding and recovery |
| P1 | Client metadata cannot be corrected | Added owner-scoped snapshot-checked customer editing |
| P1 regression risk | Private onboarding business cannot use public catalog reader | Added authenticated owner catalog; public privacy retained |
| P1 deployment | Startup unnecessarily requires AI/storage for manual bookkeeping | Optional adapters may be absent; mandatory DB/Auth/CORS stay strict |
| P1 deployment | RLS tables require explicit runtime-role provisioning | Isolated role verification and owner provisioning instructions; no shared changes |
| P1 historical | Generic login errors obscure connectivity/Auth failures | Preserved base `f2156fa` fix and its regression coverage |

## Public read-only observations

On 6 November at 12:54–13:01 UTC, Pages `/` and `/register` served the SPA over HTTPS. This does not
prove signup works. Render health returned 200 after an earlier 40-second timeout;
OpenAPI reported **0.7.2**, GET-only `/businesses`, and no research routes. Unauthenticated
`/me` returned **401 AUTH_REQUIRED**. Pages-origin preflight was allowed; foreign-origin
preflight was rejected. No live account, email, money operation or AI request was used.
Deployed frontend SHA, DB migration head, persistence, backups and runtime rights are
not independently confirmed. The public bundle scan did not complete; do not infer
secret absence from the HTTP checks.

## Intended hosted data path

```mermaid
flowchart LR
  Browser[Independent browser / HTTPS] --> Web[Static frontend]
  Browser -->|signUp / login / session| Auth[Supabase Auth]
  Browser -->|Bearer JWT / exact CORS origin| API[Remote FastAPI]
  API -->|verify issuer audience signature| Auth
  API -->|membership + transactions| DB[(Managed PostgreSQL)]
  API -->|approved server-only adapters| AI[Optional AI providers]
  AI --> Draft[Validated draft]
  Draft --> Confirm[Seller explicitly confirms]
  Confirm --> API
```

The locally verified path substitutes isolated PostgreSQL and an explicitly synthetic
JWT issuer/AI adapter. It is never presented as physical-device, real Supabase email or
live provider acceptance. See [test results](QADAM_CROSS_DEVICE_TEST_RESULTS.md) and
[remaining blockers](QADAM_REMAINING_BLOCKERS.md).
