"""Staging SQL is inert; isolated PostgreSQL verifies a restricted runtime role."""

from uuid import uuid4

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.exc import DBAPIError

from app.models import Base
from tools.runtime_role import GRANTS, RLS_WRITES, render


@pytest.mark.parametrize(
    "database,role",
    [
        ("production", "qadam_runtime"),
        ("postgres", "qadam_runtime"),
        ("qadam_staging_test;DROP", "qadam_runtime"),
        ("sample_test", "anon"),
        ("sample_test", "authenticated"),
        ("sample_test", "postgres"),
        ("sample_test", "qadam_x;SELECT"),
    ],
)
def test_runtime_sql_rejects_unapproved_targets(database, role):
    with pytest.raises(ValueError):
        render(database, role)


def test_runtime_sql_is_fixed_scope_without_privileged_role_changes():
    statement = render("qadam_staging_example", "qadam_api_staging")
    assert 'TO "qadam_api_staging"' in statement
    assert 'GRANT CONNECT ON DATABASE "qadam_staging_example" TO "qadam_api_staging"' in statement
    assert "CREATE ROLE" not in statement and "ALTER ROLE" not in statement
    assert "GRANT ALL" not in statement and "GRANT DELETE" not in statement
    assert "GRANT CREATE" not in statement and "ALTER TABLE" not in statement
    assert "TO PUBLIC" not in statement and "TO anon" not in statement
    assert "TO authenticated" not in statement
    assert "FOR SELECT" in statement and "FOR INSERT" in statement
    assert "WITH CHECK (true)" in statement
    assert set(RLS_WRITES) <= set(GRANTS)


@pytest.mark.postgres
def test_actual_api_with_nonowner_runtime_and_default_denied_probe(ledger_api):
    api = ledger_api
    admin = api["engine"]
    role = f"qadam_api_test_{uuid4().hex[:12]}"
    probe = f"qadam_probe_test_{uuid4().hex[:12]}"
    # Work on SCRAM clusters too; never inherit the administrator's password or
    # require weakening pg_hba.conf to trust. Generated hex is safe SQL literal data.
    password = uuid4().hex + uuid4().hex
    runtime = create_engine(admin.url.set(username=role, password=password))
    untrusted = create_engine(admin.url.set(username=probe, password=password))
    assert admin.url.database.endswith("_test")
    created = []
    public_connect = False
    try:
        with admin.begin() as db:
            public_connect = db.scalar(
                text(
                    "SELECT EXISTS (SELECT 1 FROM pg_database d, "
                    "LATERAL aclexplode(coalesce(d.datacl, acldefault('d', d.datdba))) a "
                    "WHERE d.datname=current_database() AND a.grantee=0 "
                    "AND a.privilege_type='CONNECT')"
                )
            )
            # A hardened managed DB may revoke the default PUBLIC connection grant.
            db.exec_driver_sql(f'REVOKE CONNECT ON DATABASE "{admin.url.database}" FROM PUBLIC')
            for name in (role, probe):
                db.exec_driver_sql(
                    f'CREATE ROLE "{name}" LOGIN NOINHERIT NOSUPERUSER '
                    f"NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '{password}'"
                )
                created.append(name)
            db.exec_driver_sql(f'GRANT CONNECT ON DATABASE "{admin.url.database}" TO "{probe}"')
        with admin.connect().execution_options(isolation_level="AUTOCOMMIT") as db:
            db.exec_driver_sql(render(admin.url.database, role))
            # Reapplying the reviewed template is idempotent, still role-specific.
            db.exec_driver_sql(render(admin.url.database, role))
        with runtime.connect() as db:
            assert db.scalar(text("SELECT current_user")) == role
            assert db.scalar(text("SELECT session_user")) == role
            flags = db.execute(
                text("SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user")
            ).one()
            assert flags == (False, False)
            assert not db.scalar(text("SELECT has_schema_privilege(current_user,'qadam','CREATE')"))
            assert not db.scalar(
                text("SELECT has_table_privilege(current_user,'qadam.operations','DELETE')")
            )
            assert not db.scalar(
                text(
                    "SELECT has_column_privilege(current_user,'qadam.operations',"
                    "'sales_delta_minor','UPDATE')"
                )
            )

        api["app"].state.engine = runtime
        client = api["client"]
        headers = {**api["a"], "Idempotency-Key": "restricted-onboarding"}
        response = client.post("/api/v1/businesses", headers=headers, json={"name": "Жеке дүкен"})
        assert response.status_code == 201, response.text
        business = response.json()
        assert client.get("/api/v1/business-creation-result", headers=headers).json() == {
            "status": "completed",
            "business": business,
        }
        assert client.get(
            f"/api/v1/businesses/{business['id']}/catalog", headers=api["a"]
        ).json() == {
            "id": business["id"],
            "catalog": [],
        }
        body = {"display_name": "Оқу клиент", "note": "", "contact": None}
        customer_url = f"/api/v1/businesses/{business['id']}/customers"
        customer_response = client.post(customer_url, headers=headers, json=body)
        assert customer_response.status_code == 201, customer_response.text
        customer = customer_response.json()
        lookup = f"/api/v1/businesses/{business['id']}/customer-creation-result"
        assert client.get(lookup, headers=headers).json()["customer"] == customer
        operation = client.post(
            f"/api/v1/businesses/{business['id']}/operations",
            headers=headers,
            json={
                "kind": "sale",
                "description": "Synthetic runtime test",
                "total_minor": 300000,
                "received_minor": 100000,
                "customer_id": customer["id"],
            },
        )
        assert operation.status_code == 200, operation.text
        repayment = client.post(
            f"/api/v1/businesses/{business['id']}/operations",
            headers={**api["a"], "Idempotency-Key": "restricted-repayment"},
            json={
                "kind": "repayment",
                "description": "Synthetic runtime test",
                "amount_minor": 50000,
                "sale_id": operation.json()["operation"]["id"],
            },
        )
        assert repayment.status_code == 200, repayment.text
        update = client.patch(
            f"{customer_url}/{customer['id']}",
            headers=api["a"],
            json={"expected": body, "changes": {**body, "note": "Updated"}},
        )
        assert update.status_code == 200 and update.json()["balance_minor"] == 150000
        assert client.get(customer_url, headers=api["b"]).status_code == 404

        feedback_url = f"/api/v1/businesses/{business['id']}/research/feedback"
        feedback = client.post(
            feedback_url,
            headers=api["a"],
            json={
                "client_request_id": str(uuid4()),
                "language": "kk",
                "consent": True,
                "features_used": [],
                "sales_debt_clarity": None,
                "forecast_usefulness": None,
                "risk_clarity": None,
                "improve_first": "Synthetic runtime permission test",
            },
        )
        assert feedback.status_code == 201, feedback.text
        assert (
            client.get(feedback_url, headers=api["a"]).json()["items"][0]["id"]
            == feedback.json()["id"]
        )
        listing_body = {
            "species": "cattle",
            "quantity": 2,
            "price_per_head_minor": 35000000,
            "locality": "Taraz",
            "contact": "@synthetic_test",
            "contact_consent": True,
        }
        listing = client.post(
            "/api/v1/livestock/listings",
            json=listing_body,
            headers={**api["a"], "Idempotency-Key": str(uuid4())},
        )
        assert listing.status_code == 200, listing.text
        listing_path = "/api/v1/livestock/listings/" + listing.json()["id"]
        edited = client.put(
            listing_path,
            json={**listing_body, "quantity": 3},
            headers={**api["a"], "Idempotency-Key": str(uuid4())},
        )
        assert edited.status_code == 200 and edited.json()["quantity"] == 3
        assert client.get(listing_path).json()["id"] == listing.json()["id"]

        with admin.begin() as db:
            # Probe has explicit table grants but no API policy or role membership.
            db.exec_driver_sql(f'GRANT USAGE ON SCHEMA qadam TO "{probe}"')
            db.exec_driver_sql(
                f'GRANT SELECT,INSERT ON qadam.business_creation_requests TO "{probe}"'
            )
        with untrusted.connect() as db:
            assert db.scalar(text("SELECT count(*) FROM qadam.business_creation_requests")) == 0
            with pytest.raises(DBAPIError):
                db.execute(
                    text(
                        "INSERT INTO qadam.business_creation_requests "
                        "(created_by,key,request_hash,business_id,response_json) "
                        "VALUES (:owner,'forbidden','hash',:business,'{}')"
                    ),
                    {"owner": api["owner_a"], "business": business["id"]},
                )
        with admin.connect() as db:
            runtime_oid = db.scalar(
                text("SELECT oid FROM pg_roles WHERE rolname=:name"), {"name": role}
            )
            policies = db.execute(
                text(
                    "SELECT polroles FROM pg_policy WHERE "
                    "polrelid='qadam.business_creation_requests'::regclass"
                )
            ).all()
            assert policies and all(list(row[0]) == [runtime_oid] for row in policies)
    finally:
        api["app"].state.engine = admin
        runtime.dispose()
        untrusted.dispose()
        with admin.begin() as db:
            if public_connect:
                db.exec_driver_sql(f'GRANT CONNECT ON DATABASE "{admin.url.database}" TO PUBLIC')
            tables = ", ".join(f"qadam.{table.name}" for table in Base.metadata.sorted_tables)
            db.execute(text(f"TRUNCATE {tables} CASCADE"))
            for name in created:
                # Both fresh roles are owned by this test and cannot own schema/tables.
                db.exec_driver_sql(f'DROP OWNED BY "{name}"')
                db.exec_driver_sql(f'DROP ROLE "{name}"')
