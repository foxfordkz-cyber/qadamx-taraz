# Restricted API role for approved isolated staging

This is an owner-reviewed preparation tool, not a deployment or a shared-database
migration. `apps/api/tools/runtime_role.py` only prints SQL. It never connects,
creates a database/role, changes Supabase settings, or executes a grant. Cloud use
still requires the owner's approval and a separately provisioned staging database.

## Why preparation is necessary

Migrations deny direct browser access to private receipt, feedback and livestock
tables using RLS with no browser policies. A fresh non-owner PostgreSQL API role
therefore needs explicit server-only grants and policies; simply granting table
SELECT/INSERT is insufficient. Using a table-owner/superuser/BYPASSRLS account would
conceal this deployment requirement. Existing code tests with elevated fixture
roles do not prove hosted runtime permissions.

The generated policies target one dedicated API login role. They trust the API's
existing verified Supabase JWT and per-business membership/ownership checks.
They are **not per-user database RLS isolation**: the trusted API DB credential can
access the API's tenant rows. It must never be shipped to the browser, mobile app,
Supabase anon/authenticated roles or shared with end users. No browser JWT policy,
AuthProvider, tenant predicate, ledger arithmetic or financial contract is changed.

## Owner steps after approval

1. Provision a separate staging database and apply reviewed migrations through0010
   with a migration role that owns schema/tables. Do not use the runtime account
   for migrations or seeds. Confirm private data/retention and backup policy.
2. Create a new dedicated API role through the secured DBA channel with LOGIN,
   NOINHERIT, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION, NOBYPASSRLS. Set
   its secret through the provider's secured console or interactive password flow.
   Never put its password in SQL files, shell history, Git or browser configuration.
   It must not own the database/schema/tables or inherit/grant role membership.
3. From apps/api, render the exact staging database/role SQL for review:

   ```powershell
   uv run python -m tools.runtime_role --database qadam_staging_example --role qadam_api_staging
   ```

   This prints a transaction with exact target checks. Only `*_test` or
   `qadam_staging_*` names are accepted; arbitrary production names are rejected.
   Review the output and inventory before applying it with DBA credentials to the
   approved staging database. This repository does not apply it automatically.
4. Configure only the server's DATABASE_URL with the dedicated runtime credential.
   Test onboarding/recovery, customer create/edit, a synthetic authorized
   sale/repayment, catalog, feedback and optional livestock workflows. Confirm all
   unauthorized API attempts still fail. Use separate temporary test accounts.
5. After future migrations, review the explicit table/column allowlist again.
   There are no default privileges or blanket future-table grants.

## Permission scope and checks

The generator grants CONNECT only to the named database, schema USAGE, named-table reads/inserts and only the update
columns the existing API uses. It does not grant DELETE, TRUNCATE, schema CREATE,
role ownership, privileged role attributes or ledger amount/tenant updates.
PostgreSQL row-locking reads require an UPDATE privilege: `operations.id`,
`businesses.id` and `memberships.role` supply that capability for the existing
FOR UPDATE/FOR SHARE code. These are trusted server capabilities, not a claim of
cryptographically immutable ledger storage. Ledger changes remain through the
existing verified routes, and actual monetary-column UPDATE privileges are denied.

RLS SELECT/INSERT policies cover business/customer receipts, feedback and livestock
requests. Listings/photos additionally receive UPDATE policies; market registry is
read-only. Each policy targets the exact runtime role and a stable role-specific
policy name. PUBLIC, anon, authenticated and unrelated roles receive no policy or
grant. Reapplying the same template is idempotent and does not remove another
role's policies. Existing unrelated privileges must be inventoried by the owner;
the template does not revoke or claim to audit a pre-existing deployment.

## Reproduction and evidence

`uv run pytest tests/test_runtime_role.py -q` uses existing `pg_engine` safety gates:
a fresh empty disposable TEST_DATABASE_URL ending `_test`, different from the
disposable reference DATABASE_URL. It creates uniquely named test-only LOGIN roles
on that isolated cluster, checks a nonowner/non-BYPASSRLS session, exercises real
FastAPI routes and PostgreSQL writes, and removes only those new roles/test rows.

The disposable test revokes default PUBLIC CONNECT, verifies the explicit runtime connection
grant, and restores the original database access during cleanup. The probe role receives
its own connection grant and explicit receipt table SELECT/INSERT privileges but no API
policy: it still sees zero rows and cannot insert. API policies must name only the
dedicated runtime role. The test also checks no schema CREATE, ledger DELETE or
monetary-column UPDATE privilege. This is local infrastructure evidence, not real
Supabase login, managed cloud-role acceptance or production readiness.

Final local result, 2026-11-07: **9 passed in3.81s** (8 pure safeguards,1 PostgreSQL
lifecycle), including explicit CONNECT with PUBLIC CONNECT revoked in the test DB.
The lifecycle verified private onboarding/recovery/catalog, customer create/edit
and recovery, sale/repayment, consented feedback save/read, livestock create/edit/read,
and the unrelated-role deny checks. Photos/hosted Storage and paid AI were not run.
An existing Starlette/httpx deprecation warning remains; no failing assertion.
