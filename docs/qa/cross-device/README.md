# Cross-device evidence — 6–7 November 2026

Source branch: `feature/qadam-cross-device-readiness`, based on `f2156fa6bb92016eb455b7fc1c6abf6de5ef40a8`.
Implementation commit: `d4420fe6bc7d136b9f58bf737633840519491f78`. All accounts,
businesses, customers, ledger entries and AI answers in this directory are synthetic.
These are local tests with the real FastAPI/PostgreSQL implementation and installed
Chrome 157.0.8103.38, a test JWT issuer and an offline AI adapter. They do not establish
live Supabase, email, provider, hosted availability or physical-device acceptance.

## Financial evidence

- [UI/API/SQL checkpoint](new-owner-checkpoint.json): 4200 KZT sales, 2200 receipts,
  2000 debt; four operations, no duplicate operation, independent browser context.
- [Checkpoint screenshot](screenshots/new-owner-financial-checkpoint.png).
- [Restart and restore comparison](restart-restore.json): 16 table hashes/counts,
  including operations and migration head, identical after an isolated restore.
- [Read-only comparison script](verify-restore.py). The dump and test cluster remain
  in ignored local `tmp/cross-device/`; no shared or production database was used.
- [Post-interruption read comparison](post-interruption-persistence.json): same
  16 tables and monetary totals after PostgreSQL recovered on 7 November.

## Responsive evidence — EMULATED

Each screenshot was taken after the tested screen finished loading. The automated
matrix checks nine routes, dialogs, Escape and horizontal overflow in RU/KZ. Browser
viewport sizes do not prove real Safari, touchscreen, keyboard or microphone behavior.

| Width | RU dashboard | KZ dashboard |
|---|---|---|
| 360 | [image](screenshots/dashboard-ru-360.png) | [image](screenshots/dashboard-kk-360.png) |
| 390 | [image](screenshots/dashboard-ru-390.png) | [image](screenshots/dashboard-kk-390.png) |
| 768 | [image](screenshots/dashboard-ru-768.png) | [image](screenshots/dashboard-kk-768.png) |
| 1366 | [image](screenshots/dashboard-ru-1366.png) | [image](screenshots/dashboard-kk-1366.png) |
| 1920 | [image](screenshots/dashboard-ru-1920.png) | [image](screenshots/dashboard-kk-1920.png) |

Additional loaded views: [customers360](screenshots/customers-ru-360.png),
[edit390 KZ](screenshots/customer-edit-kk-390.png),
[catalog390](screenshots/catalog-ru-390.png),
[research1366 KZ](screenshots/research-kk-1366.png).

## Test provenance

The JUnit files preserve actual executions; counts and earlier failures are explained
in [the execution report](../../../QADAM_CROSS_DEVICE_TEST_RESULTS.md). The original
11-case browser run includes the full new-owner financial flow. The later 10-case
run strengthens loaded-screen assertions and adds customer-edit screenshots. It is
not eleven additional financial flows. No screenshots from other tasks are reused.
The pytest XML replaces one synthetic secret-shaped value in an unsafe-inventory
test name with `SYNTHETIC_TOKEN_REDACTED`; test outcomes/counts are unchanged. The
original execution file stays in the ignored local log directory.

Final results: [665 Vitest](vitest-final.xml), [911 pytest](pytest-full.xml),
[9 runtime-role checks](pytest-runtime-final.xml), [11 new-owner/browser](playwright-cross-device.xml),
[10 strengthened layouts](playwright-loaded-layout.xml), [22 existing browser](playwright-core-final.xml).
The two layout runs overlap. [Implementation file inventory](implementation-files.txt)
and [local commit history](implementation-commits.txt) record task ownership/scope.

No JWT, auth state, real email/password, audio or merchant data is included here.
All artifacts remain local; publication is not authorized by this task.
