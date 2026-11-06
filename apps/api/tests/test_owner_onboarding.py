"""Real PostgreSQL acceptance for owner provisioning; no shared database access."""

import threading
from concurrent.futures import ThreadPoolExecutor
from uuid import UUID, uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import delete, event, func, select, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app.models import Base, Business, BusinessCreationRequest, CatalogItem, Membership
from app.services import businesses

pytestmark = pytest.mark.postgres
BODY = {"name": "Жеке дүкен 🛍", "category": "other"}


@pytest.fixture
def api(ledger_api):
    yield ledger_api
    # This fixture has verified an empty dedicated *_test DB before migration/seed.
    # Remove isolated test rows before testing a downgrade to a public-only release.
    with ledger_api["engine"].begin() as connection:
        tables = ", ".join(f"qadam.{table.name}" for table in Base.metadata.sorted_tables)
        connection.execute(text(f"TRUNCATE {tables} CASCADE"))


def post(api, body=None, key="onboarding", headers=None):
    return api["client"].post(
        "/api/v1/businesses",
        json=BODY if body is None else body,
        headers={**(api["a"] if headers is None else headers), "Idempotency-Key": key},
    )


def lookup(api, key="onboarding", headers=None):
    return api["client"].get(
        "/api/v1/business-creation-result",
        headers={**(api["a"] if headers is None else headers), "Idempotency-Key": key},
    )


def counts(api):
    with Session(api["engine"]) as db:
        return tuple(
            db.scalar(select(func.count()).select_from(model))
            for model in (Business, Membership, BusinessCreationRequest)
        )


def test_zero_membership_owner_provisions_private_business(api, signing):
    user = uuid4()
    headers = {"Authorization": "Bearer " + signing[1](user)}
    client = api["client"]
    assert client.get("/api/v1/me", headers=headers).json()["businesses"] == []
    before = counts(api)
    response = post(api, headers=headers)
    assert response.status_code == 201, response.text
    data = response.json()
    assert data["name"] == BODY["name"] and data["role"] == "owner"
    assert counts(api) == tuple(n + 1 for n in before)
    assert client.get("/api/v1/me", headers=headers).json()["businesses"] == [data]
    assert (
        client.get(f"/api/v1/businesses/{data['id']}/summary", headers=headers).json()[
            "outstanding_minor"
        ]
        == 0
    )
    assert (
        client.get(f"/api/v1/businesses/{data['id']}/customers", headers=api["a"]).status_code
        == 404
    )
    with Session(api["engine"]) as db:
        row = db.get(Business, UUID(data["id"]))
        assert row.venue_id is None and row.is_public is False and row.is_demo is False
        assert db.get(Membership, (user, row.id)).role == "owner"
    assert all(row["id"] != data["id"] for row in client.get("/api/v1/businesses").json()["items"])
    assert client.get("/api/v1/businesses/" + data["slug"]).status_code == 404
    inquiry = {
        "client_request_id": str(uuid4()),
        "visitor_name": "Test",
        "contact": "test",
        "message": "Test",
    }
    assert (
        client.post(f"/api/v1/businesses/{data['id']}/inquiries", json=inquiry).status_code == 404
    )


def test_receipt_recovery_same_key_and_changed_body(api):
    assert lookup(api).json() == {"status": "not_observed", "business": None}
    first = post(api, {"name": "  Жеке дүкен 🛍  "}).json()
    before = counts(api)
    repeated = post(api)
    assert repeated.status_code == 201 and repeated.json() == first
    assert lookup(api).json() == {"status": "completed", "business": first}
    assert counts(api) == before
    conflict = post(api, {**BODY, "name": "Другой магазин"})
    assert (
        conflict.status_code == 409 and conflict.json()["error"]["code"] == "IDEMPOTENCY_CONFLICT"
    )
    assert lookup(api, headers=api["b"]).json()["status"] == "not_observed"
    assert post(api, headers=api["b"]).json()["id"] != first["id"]
    assert repeated.headers["cache-control"] == lookup(api).headers["cache-control"] == "no-store"


@pytest.mark.parametrize(
    "body",
    [
        {"name": " "},
        {"name": "a" * 201},
        {"name": "😀" * 201},
        {"name": 123},
        {"name": "a\u0000b"},
        {"name": "one", "category": ""},
        {"name": "one", "category": "a" * 101},
        {"name": "one", "user_id": str(uuid4())},
        {"name": "one", "venue_id": str(uuid4())},
        {"name": "one", "is_public": True},
    ],
)
def test_invalid_input_cannot_provision_or_grant_foreign_rights(api, body):
    before = counts(api)
    assert post(api, body).status_code == 422
    assert counts(api) == before


def test_auth_key_and_unicode_boundaries(api):
    assert post(api, headers={}).status_code == lookup(api, headers={}).status_code == 401
    assert api["client"].post("/api/v1/businesses", json=BODY, headers=api["a"]).status_code == 422
    for key in ("", "space key", "a" * 201):
        assert post(api, key=key).status_code == 422
    for index, name in enumerate(("ӘҒҚҢӨҰҮҺІ", "😀" * 200, "Ж" * 200)):
        response = post(api, {"name": name}, key=str(index))
        assert response.status_code == 201 and response.json()["name"] == name


@pytest.mark.parametrize("different", [False, True])
def test_concurrent_same_key_is_one_creation(api, different):
    before = counts(api)
    barrier = threading.Barrier(4)

    def run(index):
        barrier.wait(timeout=10)
        return post(api, {**BODY, "name": str(index) if different else BODY["name"]})

    with ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(run, range(4)))
    successes = [response for response in responses if response.status_code == 201]
    assert len(successes) == (1 if different else 4)
    assert all(response.status_code in (201, 409) for response in responses)
    assert len({response.json()["id"] for response in successes}) == 1
    assert counts(api) == tuple(n + 1 for n in before)


def test_atomic_rollback_and_owner_limit(api, monkeypatch):
    before = counts(api)

    def fail(db, *_):
        if any(isinstance(row, BusinessCreationRequest) for row in db.new):
            raise RuntimeError("injected receipt failure")

    event.listen(Session, "before_flush", fail)
    try:
        response = post(api)
        assert response.status_code == 500 and "injected" not in response.text
    finally:
        event.remove(Session, "before_flush", fail)
    assert counts(api) == before
    assert lookup(api).json()["status"] == "not_observed"
    monkeypatch.setattr(businesses, "MAX_OWNED_BUSINESSES", 0)
    assert post(api).status_code == 429
    assert counts(api) == before


def test_revocation_does_not_restore_access_from_receipt(api):
    business = UUID(post(api).json()["id"])
    with Session(api["engine"]) as db, db.begin():
        db.execute(
            delete(Membership).where(
                Membership.business_id == business, Membership.user_id == api["owner_a"]
            )
        )
    assert post(api).status_code == lookup(api).status_code == 404


def test_receipt_privacy_and_downgrade_guard(api):
    with api["engine"].connect() as db:
        assert db.scalar(
            text(
                "SELECT relrowsecurity FROM pg_class WHERE oid = "
                "'qadam.business_creation_requests'::regclass"
            )
        )
        assert not db.scalar(
            text(
                "SELECT EXISTS (SELECT 1 FROM pg_class, "
                "LATERAL aclexplode(relacl) a WHERE oid = "
                "'qadam.business_creation_requests'::regclass AND grantee=0)"
            )
        )
    post(api)
    with pytest.raises(DBAPIError, match="Cannot downgrade while private businesses exist"):
        command.downgrade(Config("alembic.ini"), "0009_research_feedback")
    command.check(Config("alembic.ini"))


def test_owner_catalog_for_private_store_is_private_and_localized(api):
    data = post(api).json()
    path = f"/api/v1/businesses/{data['id']}/catalog"
    client = api["client"]
    assert client.get(path).status_code == 401
    assert client.get(path, headers=api["b"]).status_code == 404
    response = client.get(path, headers=api["a"])
    assert response.status_code == 200 and response.json() == {"id": data["id"], "catalog": []}
    assert response.headers["cache-control"] == "no-store"
    with Session(api["engine"]) as db, db.begin():
        db.add(
            CatalogItem(
                business_id=UUID(data["id"]),
                name="Товар",
                price_minor=120000,
                available=True,
                is_demo=False,
                name_i18n={"kk": "Тауар"},
            )
        )
    response = client.get(path, headers=api["a"], params={"lang": "kk"})
    item = response.json()["catalog"][0]
    assert item["name"] == "Тауар" and item["price_minor"] == 120000
    assert item["business_id"] == data["id"]
    assert client.get("/api/v1/businesses/" + data["slug"]).status_code == 404
