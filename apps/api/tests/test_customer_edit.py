"""Tenant-safe contact edits without changing financial identity or history."""

import threading
from concurrent.futures import ThreadPoolExecutor
from uuid import UUID, uuid4

import pytest
from sqlalchemy import event, select
from sqlalchemy.orm import Session

from app.models import Customer, CustomerCreationRequest, Operation

pytestmark = pytest.mark.postgres
ORIGINAL = {"display_name": "Қазақ клиент", "note": "Исходная заметка", "contact": None}
DESIRED = {
    "display_name": "Қазақ клиент 🛍",
    "note": "Жаңа\nзаметка",
    "contact": "test@example.test",
}


def create(api):
    response = api["client"].post(
        f"/api/v1/businesses/{api['business']}/customers",
        headers={**api["a"], "Idempotency-Key": "edit-fixture"},
        json=ORIGINAL,
    )
    assert response.status_code == 201
    return response.json()


def patch(api, customer, body=None, headers=None, business=None):
    return api["client"].patch(
        f"/api/v1/businesses/{business or api['business']}/customers/{customer}",
        json=body or {"expected": ORIGINAL, "changes": DESIRED},
        headers=api["a"] if headers is None else headers,
    )


def snapshot(api, customer):
    with Session(api["engine"]) as db:
        row = db.get(Customer, UUID(customer))
        return {key: getattr(row, key) for key in ORIGINAL}


def test_edit_replay_preserves_id_balance_ledger_and_creation_receipt(ledger_api):
    api = ledger_api
    customer = create(api)
    response = api["client"].post(
        f"/api/v1/businesses/{api['business']}/operations",
        headers={**api["a"], "Idempotency-Key": "edit-sale"},
        json={
            "kind": "sale",
            "customer_id": customer["id"],
            "description": "Synthetic test",
            "total_minor": 300000,
            "received_minor": 100000,
        },
    )
    assert response.status_code == 200
    with Session(api["engine"]) as db:
        before = [tuple(row) for row in db.execute(select(Operation.__table__)).all()]
    for _ in range(2):
        updated = patch(api, customer["id"])
        assert updated.status_code == 200, updated.text
        assert updated.json() == {**customer, **DESIRED, "balance_minor": 200000}
        assert updated.headers["cache-control"] == "no-store"
    assert snapshot(api, customer["id"]) == DESIRED
    with Session(api["engine"]) as db:
        assert [tuple(row) for row in db.execute(select(Operation.__table__)).all()] == before
        receipt = db.get(CustomerCreationRequest, (api["business"], api["owner_a"], "edit-fixture"))
        assert receipt.response_json == customer
    fresh = api["client"].get(
        f"/api/v1/businesses/{api['business']}/customers",
        params={"ids": customer["id"]},
        headers=api["a"],
    )
    assert fresh.json()["items"] == [updated.json()]


def test_stale_snapshot_cannot_overwrite_a_newer_edit(ledger_api):
    api = ledger_api
    customer = create(api)
    assert patch(api, customer["id"]).status_code == 200
    response = patch(
        api, customer["id"], {"expected": ORIGINAL, "changes": {**DESIRED, "note": "Stale edit"}}
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "CUSTOMER_EDIT_CONFLICT"
    assert "Жаңа" not in response.text  # conflict does not echo a private record
    assert snapshot(api, customer["id"]) == DESIRED
    final = {**DESIRED, "contact": None}
    assert patch(api, customer["id"], {"expected": DESIRED, "changes": final}).status_code == 200
    assert snapshot(api, customer["id"]) == final


def test_edit_auth_tenant_and_unknown_customer(ledger_api):
    api = ledger_api
    customer = create(api)
    assert patch(api, customer["id"], headers={}).status_code == 401
    assert patch(api, customer["id"], headers=api["b"]).status_code == 404
    assert patch(api, api["other_customer"]).status_code == 404
    assert patch(api, customer["id"], business=api["other"]).status_code == 404
    assert patch(api, uuid4()).status_code == 404
    assert snapshot(api, customer["id"]) == ORIGINAL


@pytest.mark.parametrize(
    "change",
    [
        {"display_name": " "},
        {"display_name": "😀" * 201},
        {"display_name": "x\u0000y"},
        {"note": "a" * 2001},
        {"contact": "a" * 201},
        {"id": str(uuid4())},
        {"business_id": str(uuid4())},
        {"balance_minor": 0},
    ],
)
def test_invalid_edit_has_no_side_effect(ledger_api, change):
    api = ledger_api
    customer = create(api)
    response = patch(api, customer["id"], {"expected": ORIGINAL, "changes": {**DESIRED, **change}})
    assert response.status_code == 422
    assert snapshot(api, customer["id"]) == ORIGINAL


def test_unicode_boundaries_and_required_expected_snapshot(ledger_api):
    api = ledger_api
    customer = create(api)
    desired = {"display_name": "😀" * 200, "note": "Қ" * 2000, "contact": "І" * 200}
    assert patch(api, customer["id"], {"changes": desired}).status_code == 422
    response = patch(api, customer["id"], {"expected": ORIGINAL, "changes": desired})
    assert response.status_code == 200
    assert snapshot(api, customer["id"]) == desired


@pytest.mark.parametrize("different", [False, True])
def test_concurrent_edits_are_replayed_or_conflict(ledger_api, different):
    api = ledger_api
    customer = create(api)
    barrier = threading.Barrier(4)

    def run(index):
        barrier.wait(timeout=10)
        return patch(
            api,
            customer["id"],
            {
                "expected": ORIGINAL,
                "changes": {
                    **DESIRED,
                    "note": str(index) if different else DESIRED["note"],
                },
            },
        )

    with ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(run, range(4)))
    successful = [response for response in responses if response.status_code == 200]
    assert len(successful) == (1 if different else 4)
    assert all(response.status_code in (200, 409) for response in responses)
    assert all(response.json() == successful[0].json() for response in successful)
    assert snapshot(api, customer["id"])["note"] == successful[0].json()["note"]


def test_failed_commit_rolls_back_edit(ledger_api):
    api = ledger_api
    customer = create(api)

    def fail(db, *_):
        if any(isinstance(row, Customer) for row in db.dirty):
            raise RuntimeError("injected private failure")

    event.listen(Session, "before_flush", fail)
    try:
        response = patch(api, customer["id"])
        assert response.status_code == 500 and "private failure" not in response.text
    finally:
        event.remove(Session, "before_flush", fail)
    assert snapshot(api, customer["id"]) == ORIGINAL
