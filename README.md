<p align="center"><b>English</b> · <a href="README.ru.md">Русский</a> · <a href="README.kk.md">Қазақша</a></p>

# Qadam Business

Qadam Business is a voice-first sales and debt ledger for small market sellers in Taraz, Kazakhstan. A seller says one phrase in Kazakh or Russian, for example *"Асқарға үш мың теңгеге тауар бердім, мыңын төледі"* ("I gave Askar goods for 3,000 tenge, he paid 1,000"), and gets a draft sale with the customer, total, amount received and resulting debt. The AI model only proposes the draft. The FastAPI server validates it, computes all balances from an append-only journal in integer tiyn (1/100 tenge), and nothing is written until the seller confirms. If the model is unavailable, the same screen works as a manual form.

The project was built by a six-person student team for the Zhambyl Hub hackathon (AI track, "AI for SME & Local Business") in October 2026. Most of the product was written in the hackathon window (15–18 October 2026); later commits added a licence, docs and a research extension.

## Links

Links were checked on 2026-12-12.

| What | Where | Status at time of writing |
|---|---|---|
| Web app (storefront + seller cabinet) | https://qadamx-taraz.pages.dev | Loads (HTTP 200). Sign-in uses Supabase Auth. `/login` also has a read-only demo mode with built-in sample data. |
| API docs (Swagger UI) | https://qadamx-taraz.onrender.com/docs | Responds. The hosted API is version 0.7.2. `main` is 0.8.0 (the research endpoints are not deployed). |
| API health | https://qadamx-taraz.onrender.com/api/v1/health | Returns `{"status":"ok"}`. The free Render instance took about 78 s to wake from a cold start. |
| Database-backed endpoints on the hosted API | e.g. `GET /api/v1/venues` | **Returned `503 DATABASE_UNAVAILABLE` on 2026-12-12**, so live data in the hosted demo is currently unavailable. |
| Android test build | [APK 0.5.2 (pre-release)](https://github.com/foxfordkz-cyber/qadamx-taraz/releases/tag/mobile-v0.5.2-review68.1) | Internal pre-release. The team has not finished install acceptance on physical phones ([apps/mobile/README.md](apps/mobile/README.md)). |
| Demo videos | [GitHub release](https://github.com/foxfordkz-cyber/qadamx-taraz/releases/tag/qadam-hackathon-demo-20261017) | Russian-language recordings (90 s to 3 min, with subtitle files), recorded on training data. |
| Original documentation | [Русский](README.ru.md) · [Қазақша](README.kk.md) | Full Russian and Kazakh READMEs, including the team's release and acceptance notes. |

## Screenshots

All screens use training/synthetic data.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/readme/cabinet.webp" alt="Seller cabinet with voice sale entry and the assistant"><br><sub>Seller cabinet: voice sale entry and "Ask Qadam"</sub></td>
    <td width="50%"><img src="docs/assets/readme/sale-draft.webp" alt="Voice or text turned into a draft for review"><br><sub>Voice or text → AI draft → seller review</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/readme/analytics.webp" alt="Analytics cards and period summary"><br><sub>Analytics: 7/30-day totals and who to remind</sub></td>
    <td width="50%" align="center"><img src="docs/assets/readme/assistant.webp" alt="Ask Qadam assistant" width="80%"><br><sub>"Ask Qadam": answer from server facts plus a reminder draft</sub></td>
  </tr>
</table>

More screens, including real-device checks on a laptop, an iPhone and Android, are in the [Russian README](README.ru.md#скриншоты) and [docs/qa/evidence/voice-20261018](docs/qa/evidence/voice-20261018/).

## Features

What is implemented on `main`. "Hosted" means it was also deployed to the public URLs above.

- **Voice or text to draft** (`POST /businesses/{id}/drafts`). Takes RU/KK text (up to 4,000 characters) or audio (up to 30 s and 8 MiB). Audio is decoded to WAV in memory and is not stored. The server re-validates the model's JSON. If a field is missing or uncertain, the draft asks a clarifying question instead of guessing. An unknown payment stays `null`, not `0`. A draft is scoped to its author and business, expires after 30 minutes and can be used once.
- **Manual entry**: the same form works without AI.
- **Ledger**: sales (paid in full, partly or not at all), repayments, and reversals that keep history. Sale and customer balances are computed by the server from the journal.
- **Customers**: search and paging, a balance per customer, and idempotent creation with a recovery endpoint for lost responses.
- **Day summary and analytics**: daily totals, 7/30-day analytics, collection for the period, and debt aging (up to 7 days, 8–30 days, over 30 days).
- **"Ask Qadam" assistant** (`POST /businesses/{id}/assistant`). The server calculates the facts (sales, receipts, debts, top debtors). The model only writes the wording. Every number and customer name in the model's answer is checked against those facts. If any check fails, the server returns its own template answer (`source: "fallback"`). The assistant never writes to the ledger. It has a per-user daily limit and is off by default (`ASSISTANT_ENABLED=false`).
- **WhatsApp reminders and day summary**: these open WhatsApp with prefilled RU/KK text. The seller sends the message.
- **Public storefront**: venues as a 3D scene (React Three Fiber) or a plain list, shop catalogs, and buyer inquiries to sellers. Inquiries are idempotent and rate-limited per shop.
- **Auth and tenancy**: Supabase JWTs are verified against the project's JWKS (RS256/ES256 only). Every private shop-scoped request checks owner membership (livestock listings are scoped to the signed-in owner instead). Asking for a business you do not own returns 404.
- **Flutter app** (`apps/mobile`): the seller CRM plus "Mal bazar" livestock listings on the same API. It is an internal pre-release.
- **Research extension (on `main`, not deployed)**: sales forecasting (ridge regression compared against baselines), rule-based debt-risk flags and a consented feedback form. A teammate built it as a diploma project. See [docs/diploma-evidence](docs/diploma-evidence/README.md).

## Tech stack

| Layer | Technology (from lock files and config) |
|---|---|
| API | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, psycopg 3, PyJWT, httpx, PyAV (audio decoding), uv |
| Database and auth | PostgreSQL (hosted on Supabase), Supabase Auth (JWT), Supabase Storage for livestock photos |
| AI | Server-side adapters for Google Gemini and OpenAI (Responses API for extraction, a transcription endpoint for audio). The provider is chosen with `AI_PROVIDER`; the default in code and `render.yaml` is Gemini, and an optional one-way fallback to OpenAI is off by default. Keys exist only on the server. |
| Web | React 19, TypeScript 5.9, Vite 7, TanStack Query, React Router, React Three Fiber / three.js, Vitest, Testing Library, Playwright |
| Mobile | Flutter / Dart |
| Hosting | Render free plan for the API ([render.yaml](render.yaml): manual deploys, auto-deploy off); Cloudflare Pages for the web app (manual [GitHub Actions workflow](.github/workflows/deploy-web.yml)) |

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    Web["Web app<br/>React + TypeScript + Vite<br/>(Cloudflare Pages)"]
    Mobile["Flutter app<br/>(Android pre-release)"]
  end
  subgraph Server["API (Render)"]
    API["FastAPI<br/>JWT check + membership check"]
    Drafts["Draft service<br/>validate model JSON"]
    Ledger["Ledger service<br/>append-only journal, integer tiyn"]
    Assistant["Assistant<br/>server facts + answer check"]
  end
  Auth["Supabase Auth<br/>(JWKS)"]
  DB[("PostgreSQL<br/>schema qadam")]
  LLM["Gemini or OpenAI<br/>(server-side keys)"]

  Web --> API
  Mobile --> API
  API -->|verify token| Auth
  API --> Drafts
  API --> Ledger
  API --> Assistant
  Drafts -->|text or WAV| LLM
  Assistant -->|facts only| LLM
  Drafts -->|draft row, no money| DB
  Ledger -->|operations + idempotency record| DB
  Assistant -->|read-only| DB
```

### Voice phrase → draft → server validation → confirm

```mermaid
sequenceDiagram
  autonumber
  actor Seller
  participant Web as Web / Flutter app
  participant API as FastAPI
  participant AI as Gemini or OpenAI
  participant DB as PostgreSQL

  Seller->>Web: Speaks a phrase (RU/KK, max 30 s)
  Web->>API: POST /businesses/{id}/drafts (multipart: audio or text, locale)
  API->>DB: Check owner membership, then release the connection
  API->>API: Decode audio to WAV in memory (size and length limits)
  API->>AI: Extract kind, customer, total, received (JSON schema)
  AI-->>API: JSON with evidence quotes
  API->>API: Pydantic validation, evidence must appear in transcript,<br/>uncertain fields set to null
  API->>DB: Re-check membership, match customers, save draft (30 min, no money)
  API-->>Web: Draft + missing_fields + clarifying questions
  Seller->>Web: Reviews, fixes or answers, presses Confirm
  Web->>API: POST /businesses/{id}/operations (Idempotency-Key, draft_id)
  API->>DB: BEGIN, lock membership (FOR SHARE) and business row (FOR UPDATE)
  API->>DB: Lock draft, check unused and not expired, check key
  API->>DB: Insert journal row, mark draft used, store idempotency record
  API->>DB: COMMIT
  API-->>Web: Operation + server-computed sale and customer balances
```

If AI is not configured, times out (25 s overall deadline) or returns invalid output, the API returns a 503/504 error code such as `AI_UNAVAILABLE` or `AI_TIMEOUT`, and the client keeps the manual form.

Repository layout:

```text
apps/api            FastAPI app, Alembic migrations 0001–0009, AI adapters, pytest suite
apps/web            storefront, seller cabinet, voice ledger (React/TypeScript)
apps/mobile         Flutter app
packages/contracts  OpenAPI snapshot, JSON examples, API contracts
docs                specs, decisions, handoffs, release and acceptance reports (mostly Russian)
```

## Concurrency, idempotency and money handling

This section describes what the code does. File references are in `apps/api/app`.

**Money**
- All amounts are integer minor units (tiyn) in `*_minor` fields, stored as `BIGINT`. Pydantic uses `strict=True` integers, so floats and numeric strings are rejected (`schemas/__init__.py`).
- A PostgreSQL `CHECK` constraint (`money_shape`, `models/__init__.py`) enforces the shape of each journal row. A sale has `1 ≤ total ≤ 10^10` and `0 ≤ received ≤ total`, and needs a customer if any amount is left unpaid. A repayment has zero sales delta and a positive receipt. A reversal has non-positive deltas. The API validates the same rules first (`INVALID_AMOUNT`, `CUSTOMER_REQUIRED`).
- The journal is append-only. Corrections are `reversal` rows that point to the original (`reversal_of` is `UNIQUE`, so each row can be reversed only once). Balances are always `SUM(sales_delta - receipts_delta)` over the journal (`services/ledger.py`). No stored balance can drift.
- A repayment never increases sales.

**Idempotency**
- `POST /businesses/{id}/operations` and `/operations/{op}/reverse` require an `Idempotency-Key` header (1–200 printable ASCII characters).
- The key is stored in `idempotency_records` with primary key `(business_id, key)`, along with a SHA-256 hash of the normalised request and the full response. A replay with the same body returns the stored response. A different body returns `409 IDEMPOTENCY_CONFLICT`.
- The journal row, the idempotency record and the "draft consumed" flag are written in one transaction. The route commits before it returns, so success is never reported for uncommitted data (`routers.py`). A database error returns `503` with "retry with the same idempotency key".
- Customer creation accepts an optional key. It is scoped to `(business, user, key)` and serialised with `pg_advisory_xact_lock`. `GET /customer-creation-result` lets a client recover the result after a lost response (`services/customers.py`).
- Public inquiries use a client-generated `client_request_id` with a `UNIQUE (business_id, client_request_id)` constraint, plus a limit of 20 per shop per minute (`public_routes.py`). Livestock listing writes use the same key/fingerprint pattern with an advisory lock (`livestock_routes.py`).

**Locking and races**
- The session uses `READ COMMITTED`. Every private shop-scoped request reads the caller's membership row `FOR SHARE`, so a concurrent revocation waits for in-flight writes.
- Every financial write first takes `SELECT … FOR UPDATE` on the business row (`write_operation`). This serialises all money writes for one business. That rules out races between the idempotency check, balance reads and the insert, at the cost of per-shop write throughput.
- A repayment locks the original sale row, recomputes the remaining balance inside the transaction, and rejects overpayment with `409 BALANCE_CHANGED`. Reversing a sale that still has active repayments returns `409 DEPENDENT_PAYMENTS`.
- Draft confirmation locks the draft row. It checks that the draft is unused (`DRAFT_USED`) and unexpired (`DRAFT_EXPIRED`, using the database clock after the lock is acquired). `consumed_operation_id` is `UNIQUE`.
- Composite foreign keys such as `(business_id, customer_id)` and `(business_id, sale_id)` stop a row in one shop from referencing a customer or sale in another, even if the API layer had a bug.
- These behaviours have PostgreSQL integration tests that use threads and barriers: `test_concurrent_repayments_do_not_overpay`, `test_concurrent_same_key_creates_one_operation`, `test_concurrent_confirmations_consume_once`, `test_concurrent_same_key_confirmation_returns_same_operation`, `test_expiry_is_checked_after_waiting_for_business_lock` and `test_parallel_requests` (customer creation). See the note on PostgreSQL tests under [Testing](#testing).

**Double-submit protection in the web client** (`apps/web/src/features/ledger/data.ts`)
- An in-flight ref lock ignores a second click while a write is pending.
- The client generates the key once (`crypto.randomUUID()`) and keeps it with the pending request. If the outcome is uncertain (for example a network error), a retry reuses the same key, and the server replays the original result instead of creating a second sale. The pending request is kept in memory only, never in `localStorage`.

**Limitations / not implemented**
- `POST /drafts` is not idempotent across separate requests. Each call can create a new (money-free) draft. If the client disconnects during the final commit, an unused draft can remain until its 30-minute expiry.
- Idempotency records and customer-creation receipts have no expiry or cleanup job.
- The per-business row lock is a deliberate MVP choice. It has not been load-tested.
- The assistant's daily limit is an in-memory, per-process counter. It resets on restart and is not shared between workers.
- Creating a customer without an `Idempotency-Key` is not idempotent (legacy behaviour kept for older clients).
- Debts have no due dates, so the debt-risk rules in the research extension cannot be checked against real repayment outcomes.

## Evaluation and benchmarks

There is **no systematic accuracy or latency benchmark** in this repository. Here is what exists:

1. **AI extraction spot checks (manual, small sample).** Recorded in [docs/OPENAI_DRAFT_EVALUATION.md](docs/OPENAI_DRAFT_EVALUATION.md) and [docs/OPENAI_DEFENSE_READINESS.md](docs/OPENAI_DEFENSE_READINESS.md) (Russian), from 16 October 2026:
   - **Synthetic texts**: OpenAI matched the expected fields on 6 of 6 synthetic RU/KK/mixed texts (2.3–6.6 s per call). On the same 6 texts, Gemini returned a valid result for 4; the other 2 failed with provider HTTP 503.
   - **Audio**: three real voice notes were used with their owner's permission and are not committed. In the final full run of the chosen OpenAI pipeline, 2 of 3 were correct; one mixed-language note had the paid amount wrong. That wrong draft was never confirmed.
   - **Hosted check**: one text request to the hosted API took 4.7 s. That is a single run, not an average.
   - **Limitations**: the sample sizes are tiny, there is no word error rate, the audio is private, and the paid model calls cannot be reproduced without keys.
2. **Fixture set for live re-runs.** `docs/team5/fixtures/ai_cases.json` has 20 RU/KK/mixed phrases with expected fields. You can run it against Gemini with `uv run python scripts/smoke_ai.py --live` (needs `AI_API_KEY` and `AI_MODEL` in `apps/api/.env`). No full recorded pass over all 20 cases is in the repository.
3. **Forecasting evaluation (research extension, teammate's work).** `uv run python -m app.evaluate_research --synthetic --horizon 7 --output <file>` runs a chronological train/validation/test split and reports MAE/RMSE for ridge regression against baselines on **deterministic synthetic data**. The recorded outputs are in [docs/diploma-evidence](docs/diploma-evidence/README.md). No real-business data has been evaluated, and the method is documented in [docs/ml-evaluation-plan.md](docs/ml-evaluation-plan.md).
4. **Automated tests** check correctness (validation, isolation, concurrency). They do not measure performance.

## Quickstart (local)

Requirements: Python 3.12 and [uv](https://docs.astral.sh/uv/); Node.js 20.19+ or 22.12+; a **dedicated** PostgreSQL database; and, for sign-in, a Supabase project. An AI key is optional. Without one, the draft endpoint returns `503 AI_UNAVAILABLE` and manual entry still works.

### API

```bash
cd apps/api
uv sync --locked
cp .env.example .env          # then set DATABASE_URL, SUPABASE_URL, JWT_ISSUER, JWT_AUDIENCE, ALLOWED_ORIGINS
uv run alembic upgrade head   # migrations 0001–0009
uv run python -m app.seed --demo
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Check it at http://127.0.0.1:8000/api/v1/health and http://127.0.0.1:8000/docs. `JWT_ISSUER` must equal `SUPABASE_URL + "/auth/v1"`. Demo shops only appear in a test user's cabinet after `uv run python -m app.seed --demo --bind-owners` with `DEMO_OWNER_*` set. To enable AI, set `AI_PROVIDER=gemini` with `AI_API_KEY`/`AI_MODEL`, or `AI_PROVIDER=openai` with `OPENAI_*`. More detail is in [apps/api/README.md](apps/api/README.md) (Russian).

Verified while writing this README (Windows, Python 3.12.10, uv 0.12.10): `uv sync --locked` works. The app starts with an empty environment: `/api/v1/health` returns 200, `/docs` returns 200, database routes return `503 DATABASE_UNAVAILABLE` and a write without a token returns `401 AUTH_REQUIRED`. The `alembic` and `seed` steps were **not** run here because no PostgreSQL instance was available.

### Web

```bash
cd apps/web
npm ci
cp .env.example .env.local    # VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev -- --port 5173 --strictPort
```

`npm ci` and `npm run build` were run successfully. The dev server against a live Supabase project was not exercised here.

### Mobile (optional)

See [apps/mobile/README.md](apps/mobile/README.md) (`flutter pub get`, `flutter run --dart-define-from-file=config/public.local.json`). The mobile app was not built or tested for this README.

## API examples

Base URL: `http://127.0.0.1:8000/api/v1` locally, or `https://qadamx-taraz.onrender.com/api/v1` for the hosted API. Private routes need `Authorization: Bearer <Supabase access token>`. The full schema is at `/docs` and in [packages/contracts/openapi.json](packages/contracts/openapi.json).

**Executed** (locally and against the hosted API):

```bash
curl -s https://qadamx-taraz.onrender.com/api/v1/health
# {"status":"ok","service":"qadam-api","stage":"mvp"}
```

**Not executed** (these need a Supabase token, a seeded database and, for drafts, an AI key). The request bodies and responses below come from the validated contract examples in [packages/contracts/examples.json](packages/contracts/examples.json). The test suite checks those examples against the runtime schema.

```bash
# 1. Phrase -> draft (writes no money)
curl -s -X POST "$API/businesses/$BUSINESS_ID/drafts" \
  -H "Authorization: Bearer $TOKEN" \
  -F "text=Продал товар на 3000, Демо Асқар заплатил 1000" -F "locale=ru"
```

```json
{
  "id": "40000000-0000-4000-8000-000000000001",
  "transcript": "Продал товар на 3000, Демо Асқар заплатил 1000",
  "kind": "sale",
  "customer_query": "Демо Асқар",
  "customer_candidates": [{ "id": "f156d6e2-d862-5d02-bcbe-0fcbff9cb8a0", "display_name": "Демо Асқар" }],
  "sale_candidates": [],
  "description": "Товар",
  "total_minor": 300000,
  "received_minor": 100000,
  "amount_minor": null,
  "missing_fields": [],
  "questions": [],
  "expires_at": "2026-10-15T10:30:00Z"
}
```

```bash
# 2. Seller confirms -> one journal row; replaying the same key returns the same result
curl -s -X POST "$API/businesses/$BUSINESS_ID/operations" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "Idempotency-Key: 6f1c2d1e-confirm-1" \
  -d '{"kind":"sale","draft_id":"40000000-0000-4000-8000-000000000001",
       "customer_id":"f156d6e2-d862-5d02-bcbe-0fcbff9cb8a0",
       "description":"Учебная продажа","total_minor":300000,"received_minor":100000}'
# -> {"operation":{"kind":"sale","sales_delta_minor":300000,"receipts_delta_minor":100000,...},
#     "sale_balance_minor":200000,"customer_balance_minor":200000,...}

# 3. Later repayment of 500 tenge against that sale
curl -s -X POST "$API/businesses/$BUSINESS_ID/operations" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -H "Idempotency-Key: 6f1c2d1e-repay-1" \
  -d '{"kind":"repayment","sale_id":"<sale id>","amount_minor":50000,"description":"Доплата"}'
# Paying more than the remaining balance -> 409 {"error":{"code":"BALANCE_CHANGED",...}}

# 4. Day summary and assistant (ai=false returns the server summary without a model call)
curl -s "$API/businesses/$BUSINESS_ID/summary?date=2026-10-15" -H "Authorization: Bearer $TOKEN"
curl -s -X POST "$API/businesses/$BUSINESS_ID/assistant" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"question":"Кто мне должен больше всего?","locale":"ru","days":7,"ai":true}'
```

## Testing

| Suite | Command (from) | Result on this branch's base (`main` @ `d2be66a`), Windows, 2026-12-12 |
|---|---|---|
| API lint | `uv run ruff check .` (`apps/api`) | Passed |
| API contract drift | `uv run python -m app.export_contracts --check` (`apps/api`) | Passed ("Contracts verified") |
| API tests | `uv run pytest -q` (`apps/api`) | **256 passed, 186 skipped**. The skipped tests need PostgreSQL; see below. |
| Web API types | `npm run check:api` (`apps/web`) | Passed |
| Web typecheck / lint | `npm run typecheck`, `npm run lint` | Passed |
| Web unit/component | `npm test` (Vitest) | 639 tests in 47 files. 1 of 3 full runs passed completely. In the other 2, `src/test/mal-bazar.test.tsx` failed with "Hook timed out in 10000ms" in a `beforeAll` that imports three.js. That file passes when run on its own (4/4), so it is load-sensitive, not a logic failure. |
| Web build | `npm run build` | Passed (chunk-size warning only) |
| Web E2E | `npm run test:e2e` (Playwright) | Not run here |
| Flutter | `flutter analyze`, `flutter test` (`apps/mobile`) | Not run here (Flutter SDK not installed) |

**PostgreSQL tests.** The ledger, idempotency and concurrency tests need an **empty, dedicated** database whose name ends in `_test`, set as `TEST_DATABASE_URL`, and a different `DATABASE_URL`. The fixture applies all migrations, truncates tables between tests and downgrades at the end. Never point it at a shared database:

```bash
docker run -d --name qadam-test-db -e POSTGRES_PASSWORD=qadam -p 5433:5432 postgres:16
docker exec qadam-test-db createdb -U postgres qadam_test
# in apps/api/.env: DATABASE_URL=postgresql://postgres:qadam@127.0.0.1:5433/postgres
#                   TEST_DATABASE_URL=postgresql://postgres:qadam@127.0.0.1:5433/qadam_test
uv run pytest -q
```

These steps were not run for this README because Docker could not start on the machine used. The team's reports record full PostgreSQL runs, for example 280 backend tests passing on 16 October 2026 ([docs/OPENAI_DRAFT_EVALUATION.md](docs/OPENAI_DRAFT_EVALUATION.md)) and 357 backend tests for the combined release recorded in the [Russian README](README.ru.md#проверки-и-границы-доказательств).

## My contribution (Damir Karabek)

I'm Damir Karabek ([@foxfordkz-cyber](https://github.com/foxfordkz-cyber)), a student at L.N. Gumilyov Eurasian National University (Astana). On this project I was team captain, backend lead and release integrator. This team role is recorded in [docs/team5/00_PRODUCT_TZ.md](docs/team5/00_PRODUCT_TZ.md) and in the team table of the [Russian README](README.ru.md#команда).

Numbers below come from `git shortlog -sne` and `git blame` on `main` at `d2be66a` (2026-12-03). My git identities are `Damir <foxfordkz@gmail.com>` and `foxfordkz-cyber <foxfordkz@gmail.com>`.

| Measure | Damir | Whole repository | Share |
|---|---:|---:|---:|
| Commits on `main`, including merges | 181 | 397 | 45.6% (largest of 6 team members; GitHub's contributor graph also shows 181) |
| Non-merge commits on `main` | 116 | 312 | 37.2% |
| Merge commits on `main` (integrating team PRs) | 65 | 85 | 76% |

About 69 of my 116 non-merge commits are documentation, handoffs or release records. 26 of them carry a `Co-Authored-By` trailer for an AI coding assistant.

Areas I authored, by current `git blame` line ownership:
- **Backend (`apps/api`)**: about 85% of lines in `app/`, 86% of `tests/` and migrations 0001–0008. That covers the FastAPI app, Supabase JWT verification, the transactional ledger with idempotency and row locking, Gemini and OpenAI draft adapters with validation and cancellation handling, customer recovery, analytics, the "Ask Qadam" assistant with its fact check and fallback, the public catalog and inquiries, and the livestock API.
- **API contracts (`packages/contracts`)**: about 76% of lines (OpenAPI snapshot, examples, contract documents).
- **Deployment and release**: `render.yaml`, Render/Cloudflare Pages releases and the acceptance and release reports in `docs/`.
- **Web**: about 12% of current `apps/web/src` lines, mostly integration (public storefront, inquiry form, idempotent ledger write hook, WhatsApp reminders). Because I merged and integrated teammates' branches, some of these lines may first have been written by others.

The other five team members built the Flutter mobile app, most of the seller web cabinet, voice input, analytics and assistant screens, the visual design and 3D venue assets, QA, and Kazakh proofreading. One teammate built the research extension (forecasting, debt-risk rules, feedback form, migration 0009) as a diploma project. Their names and roles are in the [Russian README](README.ru.md#команда).

## Data and safety notes

- Venues, shops, products and customers in the demo are training data marked "Demo". There are no partnerships with the named markets, and the 3D models are schematic.
- No secrets, `.env` files, real customer debts or audio recordings are committed. Only `.env.example` templates are in the repository.
- Do not run seed, migrations or the truncating test suite against a shared database.

## License

[MIT](LICENSE)
