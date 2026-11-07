"""Render reviewed staging-only API grants; never connects to or modifies a database."""

import argparse
import hashlib
import re

# Named tables/columns only: future migrations are not automatically granted access.
GRANTS = {
    "venues": "SELECT",
    "catalog_items": "SELECT",
    "businesses": "SELECT, INSERT, UPDATE (id)",
    "memberships": "SELECT, INSERT, UPDATE (role)",
    "customers": "SELECT, INSERT, UPDATE (display_name, note, contact)",
    "operations": "SELECT, INSERT, UPDATE (id)",
    "idempotency_records": "SELECT, INSERT",
    "inquiries": "SELECT, INSERT, UPDATE (status)",
    "drafts": "SELECT, INSERT, UPDATE (consumed_operation_id)",
    "business_creation_requests": "SELECT, INSERT",
    "customer_creation_requests": "SELECT, INSERT",
    "research_feedback": "SELECT, INSERT",
    "livestock_markets": "SELECT",
    "livestock_listings": "SELECT, INSERT, UPDATE (species, quantity, price_per_head_minor, "
    "locality, locality_key, market, market_key, market_id, age_months, sex, description, "
    "contact, contact_consent, status, confirmed_on, updated_at)",
    "livestock_photos": "SELECT, INSERT, UPDATE (listing_id, position)",
    "livestock_requests": "SELECT, INSERT",
}
RLS_WRITES = {
    "business_creation_requests": ("SELECT", "INSERT"),
    "customer_creation_requests": ("SELECT", "INSERT"),
    "research_feedback": ("SELECT", "INSERT"),
    "livestock_markets": ("SELECT",),
    "livestock_listings": ("SELECT", "INSERT", "UPDATE"),
    "livestock_photos": ("SELECT", "INSERT", "UPDATE"),
    "livestock_requests": ("SELECT", "INSERT"),
}


def render(database: str, role: str) -> str:
    if not re.fullmatch(r"[a-z][a-z0-9_]{2,62}", database) or not (
        database.endswith("_test") or database.startswith("qadam_staging_")
    ):
        raise ValueError("Use an explicit *_test or qadam_staging_* database")
    if not re.fullmatch(r"qadam_[a-z0-9_]{1,50}", role):
        raise ValueError("Use a dedicated qadam_* API role, never a Supabase or built-in role")
    statements = [
        f"""-- REVIEW ONLY: no connection or execution is performed by this generator.
-- Apply only after owner approval, using migration/DBA credentials on {database}.
-- API credentials are server-only. These policies trust API authorization, not browser JWTs.
BEGIN;
DO $guard$
DECLARE target oid;
BEGIN
    IF current_database() <> '{database}' THEN
        RAISE EXCEPTION 'Wrong database for reviewed runtime grants';
    END IF;
    SELECT oid INTO target FROM pg_roles WHERE rolname = '{role}';
    IF target IS NULL THEN
        RAISE EXCEPTION 'Create the dedicated restricted runtime login role first';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE oid = target AND
               (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication
                OR rolinherit OR NOT rolcanlogin)) THEN
        RAISE EXCEPTION 'Runtime must be restricted LOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_auth_members WHERE roleid = target OR member = target) THEN
        RAISE EXCEPTION 'Runtime must not inherit or grant membership to other roles';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'qadam' AND nspowner = target)
       OR EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                  WHERE n.nspname = 'qadam' AND c.relowner = target)
       OR EXISTS (SELECT 1 FROM pg_database WHERE datname = current_database()
                  AND datdba = target) THEN
        RAISE EXCEPTION 'Runtime must not own the database, schema or tables';
    END IF;
END $guard$;
GRANT CONNECT ON DATABASE "{database}" TO "{role}";
GRANT USAGE ON SCHEMA qadam TO "{role}";"""
    ]
    for table, privileges in GRANTS.items():
        statements.append(f'GRANT {privileges} ON qadam.{table} TO "{role}";')
    suffix = hashlib.sha256(role.encode()).hexdigest()[:12]
    for table, actions in RLS_WRITES.items():
        for action in actions:
            policy = f"qadam_api_{suffix}_{action.lower()}"
            clause = {
                "SELECT": "USING (true)",
                "INSERT": "WITH CHECK (true)",
                "UPDATE": "USING (true) WITH CHECK (true)",
            }[action]
            statements.extend(
                [
                    f'DROP POLICY IF EXISTS "{policy}" ON qadam.{table};',
                    f'CREATE POLICY "{policy}" ON qadam.{table} FOR {action} TO "{role}" {clause};',
                ]
            )
    return "\n".join([*statements, "COMMIT;", ""])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True)
    parser.add_argument("--role", required=True)
    args = parser.parse_args()
    try:
        print(render(args.database, args.role), end="")
    except ValueError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
