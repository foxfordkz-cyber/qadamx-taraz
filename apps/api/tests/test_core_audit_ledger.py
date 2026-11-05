"""Real PostgreSQL audit of multiple debts and exact-sale repayment boundaries."""

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from test_ledger import post, repayment, sale, summary

from app.models import Operation


@pytest.mark.postgres
def test_full_repayment_closes_only_selected_sale_and_blocks_excess(ledger_api):
    api = ledger_api
    first = post(api, sale(api), "core-first").json()["operation"]["id"]
    second = post(api, sale(api, total_minor=200000, received_minor=0), "core-second").json()[
        "operation"
    ]["id"]
    assert summary(api).json()["outstanding_minor"] == 400000
    response = post(api, repayment(first, 200000), "core-close-first")
    assert response.status_code == 200
    assert response.json()["sale_balance_minor"] == 0
    assert response.json()["customer_balance_minor"] == 200000
    assert post(api, repayment(first, 1), "core-already-closed").status_code == 409
    assert post(api, repayment(second, 200001), "core-overpay").status_code == 409
    assert post(api, repayment(second, 50000), "core-partial-second").status_code == 200
    report = summary(api).json()
    assert (report["sales_minor"], report["receipts_minor"], report["outstanding_minor"]) == (
        500000,
        350000,
        150000,
    )
    with Session(api["engine"]) as db:
        assert db.scalar(select(func.count()).select_from(Operation)) == 4
        assert db.scalar(select(func.sum(Operation.sales_delta_minor))) == 500000
        assert db.scalar(select(func.sum(Operation.receipts_delta_minor))) == 350000
