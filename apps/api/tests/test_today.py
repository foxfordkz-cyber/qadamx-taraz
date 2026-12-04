"""'What to do today': rule engine is pure; Gemini only rewords and is optional."""

from datetime import datetime, timedelta
from uuid import uuid4

import pytest

from app.services import ledger, today
from app.services.lab_llm import LabLLM

NOW = datetime(2026, 5, 20, 12, 0, tzinfo=ledger.LOCAL_TZ)


def ago(days):
    return NOW - timedelta(days=days)


def test_empty_business_has_no_items():
    assert today.build([], 0, 0, NOW, "ru", "Лавка") == []


def test_rules_pick_old_debt_then_biggest_other_debt_then_summary():
    a, b, c = uuid4(), uuid4(), uuid4()
    debtors = [
        (a, "Айгуль", 500000, ago(20)),
        (b, "Бекзат", 900000, ago(3)),
        (c, "Дина", 100000, ago(30)),
        (uuid4(), "Закрыт", 0, ago(40)),
    ]
    items = today.build(debtors, 300000, 100000, NOW, "ru", "Лавка")
    assert [i["kind"] for i in items] == ["old_debt", "remind", "day_summary"]
    assert items[0]["customer_id"] == c and items[0]["days"] == 30  # longest silence first
    assert items[1]["customer_id"] == b and items[1]["text"]
    assert all(i["reason"] and i["button_label"] for i in items) and len(items) <= 3


def test_same_day_debt_is_not_reminded_and_kazakh_text_is_used():
    items = today.build([(uuid4(), "Айгуль", 500000, NOW)], 0, 0, NOW, "kk", "Дүкен")
    assert items == []
    items = today.build([(uuid4(), "Айгуль", 500000, ago(15))], 0, 0, NOW, "kk", "Дүкен")
    assert items[0]["title"].startswith("Ескі қарыз")


def test_reworded_reasons_must_keep_numbers_and_names():
    items = today.build([(uuid4(), "Айгуль", 500000, ago(20))], 0, 0, NOW, "ru", "Лавка")
    reason = items[0]["reason"]
    assert today.checked_reasons(items, [reason + " Пожалуйста."]) == [reason + " Пожалуйста."]
    assert today.checked_reasons(items, [reason.replace("20", "21")]) is None
    assert today.checked_reasons(items, ["Кто-то должен."]) is None
    assert today.checked_reasons(items, []) is None
    assert today.checked_reasons(items, [reason.replace("Айгуль", "Айгуль-апай")])
    # A reason that never named the customer may be reworded without the name.
    plain = [{"title": "Еске салу: Айгуль", "reason": "Қарыз 8 000 ₸."}]
    assert today.checked_reasons(plain, ["Қарыз 8 000 ₸ — еске салыңыз."])


@pytest.mark.postgres
def test_today_routes_are_private_and_work_without_gemini(ledger_api):
    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}/today"
    assert api["client"].get(base).status_code == 401
    assert api["client"].get(base, headers=api["b"]).status_code == 404
    assert (
        api["client"].post(base + "/polish", json={"locale": "ru"}, headers=api["b"]).status_code
        == 404
    )
    ok = api["client"].get(base + "?locale=kk", headers=api["a"])
    assert ok.status_code == 200
    body = ok.json()
    assert body["ai"] is False and len(body["items"]) <= 3
    api["app"].state.lab = LabLLM(
        type("S", (), {"ai_api_key": None, "ai_model": "x", "lab_daily_limit": 1})()
    )
    polish = api["client"].post(base + "/polish", json={"locale": "ru"}, headers=api["a"])
    assert polish.status_code == 200 and polish.json()["ai"] is False


@pytest.mark.postgres
def test_polish_accepts_wording_that_keeps_numbers(ledger_api, monkeypatch):
    import json

    import httpx

    from app.services import lab_llm

    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}/today"
    with api["engine"].begin() as conn:
        conn.exec_driver_sql(
            "insert into qadam.operations (id,business_id,customer_id,sale_id,kind,"
            "sales_delta_minor,receipts_delta_minor,description,created_at,created_by) "
            "values ('7a000000-0000-4000-8000-0000000000e1',%s,%s,"
            "'7a000000-0000-4000-8000-0000000000e1','sale',500000,0,'x',"
            "now()-interval '20 days',%s)",
            (str(api["business"]), str(api["customer"]), str(api["owner_a"])),
        )
    plain = api["client"].get(base, headers=api["a"]).json()["items"]
    assert plain and plain[0]["kind"] == "old_debt"
    reworded = [i["reason"] + " Не забудьте." for i in plain]
    reply = {
        "candidates": [
            {
                "finishReason": "STOP",
                "content": {
                    "parts": [{"text": json.dumps({"reasons": reworded}, ensure_ascii=False)}]
                },
            }
        ]
    }
    real = httpx.AsyncClient
    monkeypatch.setattr(lab_llm, "BACKOFF", 0)
    monkeypatch.setattr(
        lab_llm.httpx,
        "AsyncClient",
        lambda **kw: real(
            transport=httpx.MockTransport(lambda r: httpx.Response(200, json=reply)), **kw
        ),
    )
    api["app"].state.lab = LabLLM(
        type(
            "S",
            (),
            {
                "ai_api_key": __import__("pydantic").SecretStr("x"),
                "ai_model": "m",
                "lab_daily_limit": 5,
            },
        )()
    )
    out = api["client"].post(base + "/polish", json={"locale": "ru"}, headers=api["a"]).json()
    assert out["ai"] is True and out["items"][0]["reason"].endswith("Не забудьте.")
