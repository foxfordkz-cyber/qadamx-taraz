# Qadam functional regression matrix — 2026-11-05

Scope: isolated local frontend + production FastAPI routes + PostgreSQL 17.11;
synthetic records, local ES256 issuer and offline AI doubles. No shared database,
real merchant data, provider budget or deployment. Execution totals and exceptions:
[QADAM_FUNCTIONAL_AUDIT.md](QADAM_FUNCTIONAL_AUDIT.md).

The 40 rows below are scenario groups, not a count of test assertions. A backend
check is not represented as a browser check. The test files identify exactly which
layer provides the evidence.

| # | Scenario | Evidence / verification layer |
|---|---|---|
| 1 | Customer create, optional contact | `diploma.acceptance.ts` UI/API/SQL; `test_customer_recovery.py` |
| 2 | Customer name search | `test_ledger.py`; `qa-customers-regression.test.tsx` |
| 3 | Duplicate names remain distinct | `stage9.acceptance.ts`; `qa-contract-regression.test.ts` |
| 4 | Customer tenant isolation | `test_customer_ids.py`, `test_ledger.py` JWT/API/PostgreSQL |
| 5 | Customer purchases and debts/history | `diploma.acceptance.ts`; `test_ledger.py` |
| 6 | Edit customer details | **NOT IMPLEMENTED**: no update endpoint/UI contract |
| 7 | Fully paid sale | `diploma.acceptance.ts` UI/API/SQL, 1200/1200 |
| 8 | Partial sale | `diploma.acceptance.ts` UI/API/SQL, 3000/1000 |
| 9 | Debt sale / mandatory customer | `test_ledger.py`; `ledger.test.tsx` |
| 10 | Double financial confirmation | `diploma.acceptance.ts`, `extraction.acceptance.ts` |
| 11 | Lost financial response and explicit retry | `final.acceptance.ts` real commit + dropped response |
| 12 | Reload preserves server records and recovery | `diploma.acceptance.ts`, `final.acceptance.ts` |
| 13 | Same-key replay does not duplicate money | `diploma.acceptance.ts`; `test_ledger.py` concurrent requests |
| 14 | Partial repayment | `diploma.acceptance.ts` UI/API/SQL, 500 |
| 15 | Full repayment | `test_core_audit_ledger.py` PostgreSQL integration |
| 16 | Multiple open sales; payment bound to one sale | `test_core_audit_ledger.py`, `test_extraction_postgres.py` |
| 17 | Overpayment and concurrent repayments | `test_ledger.py` PostgreSQL locking/invariants |
| 18 | Reverse repayment; retain history | `diploma.acceptance.ts`; `test_ledger.py` |
| 19 | Final 4200 sales / 2200 receipts / 2000 debt | `diploma.acceptance.ts` UI/API/SQL checkpoint |
| 20 | Date boundaries / no period mixing | `test_analytics.py`, `analytics-data.test.tsx` |
| 21 | Business/account switching | `diploma.acceptance.ts`; `qa-auth-regression.test.tsx` |
| 22 | Charts and summary cards | `final.acceptance.ts`; `test_analytics.py` |
| 23 | Empty business states | `diploma.acceptance.ts`, `final.acceptance.ts` |
| 24 | Refresh after writes | `diploma.acceptance.ts`; `analytics-data.test.tsx` |
| 25 | Three exact requested extraction phrases | `core-audit.acceptance.ts`: offline outputs → grounding → actual UI; not live model accuracy |
| 26 | Unknown payment, clarifications | `extraction.acceptance.ts`; `test_extraction_postgres.py` |
| 27 | Ambiguous customer needs selection | `stage9.acceptance.ts`; `test_stage9_postgres.py` |
| 28 | Manual correction/fallback form | `voice.test.tsx`, `ledger.test.tsx`; manual UI path in `diploma.acceptance.ts` |
| 29 | AI draft alone never writes ledger | `core-audit.acceptance.ts`, `extraction.acceptance.ts` SQL hash |
| 30 | Four exact Kazakh assistant questions | `test_core_audit_assistant.py` API/SQL; canned semantic selection, not live interpretation |
| 31 | Assistant customer, currency, sales vs receipts, period | `test_core_audit_assistant.py`, `test_assistant_semantics.py`; browser rendering in `diploma.acceptance.ts` |
| 32 | Assistant invalid output fallback, read-only | `diploma.acceptance.ts`; `test_assistant.py` |
| 33 | Forecast horizons 7/30 | `final.acceptance.ts`, `test_research_api.py` real SQL |
| 34 | Insufficient history | `final.acceptance.ts`; `test_forecasting.py` requires 98/144 closed daily observations |
| 35 | Chronological holdout, dates, MAE/RMSE, model reason | `test_forecasting.py`, `test_research_api.py`; browser Research rendering |
| 36 | Debt rules-v1, not learned default probability | `test_debt_risk.py`, `test_research_api.py`; Research UI |
| 37 | Feedback persistence/reload and tenant scope | `diploma.acceptance.ts`, `test_research_feedback.py` |
| 38 | Feedback consent and idempotency | `research-feedback.test.tsx`, `test_research_feedback.py` |
| 39 | Distinct RU/KZ login errors, health and retry | new `login-errors.test.ts`, `core-audit.acceptance.ts`; existing session-expiry/race suites |
| 40 | 360/390/768/1440, RU/KZ, no page overflow | eight layout cases in `final.acceptance.ts`; Dashboard/Analytics/Sale/Research and 200% font stress |

NOT VERIFIED: live Supabase service/email redirects, real AI intent extraction,
real microphone/device acceptance, merchant data quality and longitudinal model
accuracy. These are outside the isolated evidence and must not be advertised as passed.
