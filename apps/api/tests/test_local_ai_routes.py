"""Offline local tools regressions; HTTP model/ASR doubles are not live acceptance."""

import json
from types import SimpleNamespace
from unittest.mock import AsyncMock

import httpx
import pytest
from pydantic import SecretStr
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Operation
from tools import local_ai_routes
from tools.local_cloud import AcceptanceBudget, BoundedAssistant


def mount(api, tmp_path, monkeypatch, *, response=None):
    (tmp_path / "cloud-grant.json").write_text(
        json.dumps({"max_requests": 3, "max_micro_usd": 100000})
    )
    budget = AcceptanceBudget(tmp_path)
    settings = SimpleNamespace(ai_api_key=SecretStr("unit-only"), ai_model="gemini-3.5-flash-lite")
    calls = []
    client_type = httpx.AsyncClient

    def reply(request):
        calls.append(json.loads(request.content))
        assert request.url.host == "generativelanguage.googleapis.com"
        return response or httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "finishReason": "STOP",
                        "content": {
                            "parts": [
                                {
                                    "text": json.dumps(
                                        {"answer": "Спросите покупателей, какие товары им нужны."}
                                    )
                                }
                            ]
                        },
                    }
                ]
            },
        )

    monkeypatch.setattr(
        local_ai_routes.httpx,
        "AsyncClient",
        lambda **kwargs: client_type(transport=httpx.MockTransport(reply), **kwargs),
    )
    api["app"].include_router(local_ai_routes.router_for(tmp_path, settings, budget))
    return budget, calls


@pytest.mark.postgres
def test_research_documents_require_membership_and_use_only_local_model(
    ledger_api, tmp_path, monkeypatch
):
    from tools import coursework_lab

    api = ledger_api
    budget, cloud_calls = mount(api, tmp_path, monkeypatch)
    generate = AsyncMock(return_value=("test-local", '{"answer":"10","citations":[1]}'))
    monkeypatch.setattr(coursework_lab, "local_generate", generate)
    url = f"/api/v1/businesses/{api['business']}/local-ai/coursework"
    data = dict(
        question="Когда урок?",
        locale="ru",
        scope="text",
        files=[dict(name="calendar.txt", text="Урок в 10.")],
    )
    assert api["client"].post(url, json=data).status_code == 401
    assert api["client"].post(url, headers=api["b"], json=data).status_code == 404
    generate.assert_not_awaited()
    result = api["client"].post(url, headers=api["a"], json=data)
    assert result.status_code == 200
    assert result.json()["basis"] == "text"
    assert result.json()["sources"][0]["source"] == "calendar.txt · §1"
    assert budget.remaining() == 3
    assert not cloud_calls


@pytest.mark.postgres
def test_advice_auth_tenant_budget_and_no_money_writes(ledger_api, tmp_path, monkeypatch):
    api = ledger_api
    budget, calls = mount(api, tmp_path, monkeypatch)
    url = f"/api/v1/businesses/{api['business']}/local-ai/advice"
    payload = {"question": "Как улучшить ассортимент?", "locale": "ru"}
    assert api["client"].post(url, json=payload).status_code == 401
    assert api["client"].post(url, json=payload, headers=api["b"]).status_code == 404
    assert not calls
    result = api["client"].post(url, json=payload, headers=api["a"])
    assert result.status_code == 200
    assert result.json()["source"] == "ai_advice"
    assert result.json()["uses_shop_facts"] is False
    assert json.loads(calls[0]["contents"][0]["parts"][0]["text"]) == payload
    assert budget.remaining() == 2
    with Session(api["engine"]) as db:
        assert db.scalar(select(func.count()).select_from(Operation)) == 0
    budget.reserve()
    budget.reserve()
    blocked = api["client"].post(url, json=payload, headers=api["a"])
    assert blocked.status_code == 429
    assert blocked.json()["error"]["code"] == "LOCAL_AI_LIMIT"
    assert len(calls) == 1


@pytest.mark.postgres
def test_free_transcription_keeps_budget_and_rejects_other_tenant(
    ledger_api, tmp_path, monkeypatch
):
    api = ledger_api
    budget, calls = mount(api, tmp_path, monkeypatch)
    recognize = AsyncMock(return_value="Асқарға 5000 теңгеге саттым, 2000 төледі")
    monkeypatch.setattr(local_ai_routes.LocalProvider, "transcribe", recognize)
    monkeypatch.setattr(
        local_ai_routes, "normalize_audio", lambda raw, mime: b"normalized-unit-audio"
    )
    url = f"/api/v1/businesses/{api['business']}/local-ai/transcribe"

    def send(headers):
        return api["client"].post(
            url,
            headers=headers,
            data={"locale": "kk"},
            files={"audio": ("unit.wav", b"unit-audio", "audio/wav")},
        )

    assert send(api["b"]).status_code == 404
    recognize.assert_not_called()
    result = send(api["a"])
    assert result.status_code == 200
    assert result.json() == {
        "transcript": recognize.return_value,
        "source": "local_whisper",
        "external_requests": 0,
    }
    assert budget.remaining() == 3 and not calls


@pytest.mark.postgres
def test_advice_provider_failure_does_not_return_fake_success_or_retry(
    ledger_api, tmp_path, monkeypatch
):
    api = ledger_api
    budget, calls = mount(
        api, tmp_path, monkeypatch, response=httpx.Response(429, json={"error": "unit quota"})
    )
    result = api["client"].post(
        f"/api/v1/businesses/{api['business']}/local-ai/advice",
        headers=api["a"],
        json={"question": "Как привлечь клиентов?", "locale": "ru"},
    )
    assert result.status_code == 503
    assert result.json()["error"]["code"] == "AI_QUOTA_EXCEEDED"
    assert budget.remaining() == 2 and len(calls) == 1


def test_fact_assistant_budget_error_is_not_hidden_as_fallback(tmp_path):
    import asyncio

    from test_assistant import FACTS, settings

    from app.errors import APIError

    (tmp_path / "cloud-grant.json").write_text(
        json.dumps({"max_requests": 1, "max_micro_usd": 30000})
    )
    budget = AcceptanceBudget(tmp_path)
    budget.reserve()
    assistant = BoundedAssistant(settings(), budget)
    assistant.generate = AsyncMock()
    with pytest.raises(APIError) as caught:
        asyncio.run(
            assistant.answer(
                question="Сколько продал?", facts=FACTS, days=7, locale="ru", shop="Synthetic"
            )
        )
    assert caught.value.code == "LOCAL_AI_LIMIT"
    assistant.generate.assert_not_called()
