"""Requested Kazakh questions with real SQL and explicitly OFFLINE model outputs.

Verifies grounding/rendering/fallback, not live model intent classification.
"""

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session
from test_assistant import ask, bound, enable
from test_ledger import post, sale

from app.models import Operation


@pytest.mark.postgres
@pytest.mark.parametrize(
    "question,metric,expected",
    [
        ("Бүгін қанша саттым?", "today_sales", "3 000 ₸"),
        ("Қанша ақша түсті?", "today_receipts", "1 000 ₸"),
        ("Кімнің қарызы бар?", "customer", "Демо Асқар"),
        ("Асқар қанша қарыз?", "customer", "2 000 ₸"),
    ],
)
def test_requested_questions_grounded_and_read_only(ledger_api, question, metric, expected):
    api = ledger_api
    assert post(api, sale(api)).status_code == 200
    fact_id = f"debtor:{api['customer']}:balance" if metric == "customer" else f"metric:{metric}"
    enable(api, bound(fact_id))

    def snapshot():
        with Session(api["engine"]) as db:
            return db.execute(
                select(
                    Operation.id,
                    Operation.sales_delta_minor,
                    Operation.receipts_delta_minor,
                    Operation.customer_id,
                ).order_by(Operation.id)
            ).all()

    before = snapshot()
    response = ask(api, question, locale="kk", days=7)
    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "ai"  # Protocol label; provider in this test is a double.
    assert body["locale"] == "kk" and body["days"] == 7
    assert expected in body["answer"]
    facts = {f["key"]: f for f in body["facts"]}
    assert facts["today_sales"]["value_minor"] == 300000
    assert facts["today_receipts"]["value_minor"] == 100000
    assert facts["debtor"]["customer_id"] == str(api["customer"])
    assert facts["debtor"]["value_minor"] == 200000
    enable(api, '{"answer":"invented 999999"}')
    fallback = ask(api, question, locale="kk", days=7).json()
    assert fallback["source"] == "fallback"
    assert "999999" not in fallback["answer"]
    assert snapshot() == before
