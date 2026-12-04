"""Hosted lab: Gemini adapter (mock transport) and authorized routes. Not live Gemini acceptance."""

import io
import json
import wave
from types import SimpleNamespace

import httpx
import pytest
from pydantic import SecretStr

from app.errors import APIError
from app.services import lab_llm
from app.services.lab_llm import LabLLM


def settings(**changes):
    values = dict(ai_api_key=SecretStr("unit-only"), ai_model="gemini-3.8-flash", lab_daily_limit=3)
    return SimpleNamespace(**{**values, **changes})


def gemini_reply(payload, status="STOP"):
    return {
        "candidates": [
            {"finishReason": status, "content": {"parts": [{"text": json.dumps(payload)}]}}
        ]
    }


def mock_gemini(monkeypatch, handler):
    real = httpx.AsyncClient
    monkeypatch.setattr(lab_llm, "BACKOFF", 0)
    monkeypatch.setattr(
        lab_llm.httpx,
        "AsyncClient",
        lambda **kw: real(transport=httpx.MockTransport(handler), **kw),
    )


def wav_bytes():
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(16000)
        out.writeframes(b"\x00\x00" * 8000)
    return buffer.getvalue()


@pytest.mark.anyio
async def test_transient_overload_is_retried_then_succeeds(monkeypatch):
    statuses = iter([503, 504, 200])
    seen = []

    def handler(request):
        seen.append(request.headers["x-goog-api-key"])
        status = next(statuses)
        if status != 200:
            return httpx.Response(status)
        return httpx.Response(200, json=gemini_reply({"answer": "ok"}))

    mock_gemini(monkeypatch, handler)
    lab = LabLLM(settings())
    text = await lab.ask("user", system="s", user="u", schema={"type": "object"})
    assert json.loads(text) == {"answer": "ok"}
    assert len(seen) == 3


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("status", "code"),
    [(429, "AI_QUOTA_EXCEEDED"), (503, "AI_UNAVAILABLE"), (400, "AI_UNAVAILABLE")],
)
async def test_provider_failure_codes(monkeypatch, status, code):
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(status)

    mock_gemini(monkeypatch, handler)
    with pytest.raises(APIError) as caught:
        await LabLLM(settings()).ask("u", system="s", user="u", schema={"type": "object"})
    assert caught.value.code == code
    assert len(calls) == (1 if status == 400 else lab_llm.ATTEMPTS)


@pytest.mark.anyio
async def test_unconfigured_and_truncated_output_are_rejected(monkeypatch):
    with pytest.raises(APIError) as caught:
        await LabLLM(settings(ai_api_key=None)).ask(
            "u", system="s", user="u", schema={"type": "object"}
        )
    assert caught.value.code == "AI_UNAVAILABLE"
    mock_gemini(
        monkeypatch, lambda request: httpx.Response(200, json=gemini_reply({"a": 1}, "MAX_TOKENS"))
    )
    with pytest.raises(APIError) as caught:
        await LabLLM(settings()).ask("u", system="s", user="u", schema={"type": "object"})
    assert caught.value.code == "AI_INVALID_RESPONSE"


@pytest.mark.anyio
async def test_daily_limit_is_per_user_and_visible(monkeypatch):
    mock_gemini(
        monkeypatch, lambda request: httpx.Response(200, json=gemini_reply({"answer": "x"}))
    )
    lab = LabLLM(settings(lab_daily_limit=2))
    for _ in range(2):
        await lab.ask("a", system="s", user="u", schema={"type": "object"})
    assert lab.limit.remaining("a") == 0 and lab.limit.remaining("b") == 2
    with pytest.raises(APIError) as caught:
        await lab.ask("a", system="s", user="u", schema={"type": "object"})
    assert (caught.value.status, caught.value.code) == (429, "LAB_LIMIT")
    await lab.ask("b", system="s", user="u", schema={"type": "object"})


@pytest.mark.anyio
async def test_transcription_sends_inline_audio_once(monkeypatch):
    bodies = []

    def handler(request):
        bodies.append(json.loads(request.content))
        return httpx.Response(200, json=gemini_reply({"transcript": " продал мешок муки "}))

    mock_gemini(monkeypatch, handler)
    transcript = await LabLLM(settings()).transcribe("u", wav_bytes(), "ru")
    assert transcript == "продал мешок муки"
    parts = bodies[0]["contents"][0]["parts"]
    assert parts[1]["inlineData"]["mimeType"] == "audio/wav"
    assert "tools" not in bodies[0]


@pytest.mark.postgres
def test_lab_routes_require_membership_and_report_the_real_runtime(ledger_api, monkeypatch):
    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}/lab"
    for path in (
        "/status",
        "/deep-learning/anomalies",
        "/deep-learning/week?source=shop",
        "/deep-learning/range",
    ):
        assert api["client"].get(base + path).status_code == 401
        assert api["client"].get(base + path, headers=api["b"]).status_code == 404
    status = api["client"].get(base + "/status", headers=api["a"])
    assert status.status_code == 200
    body = status.json()
    assert body["runtime"] == "hosted" and body["gemini"] is False and body["model"] is None
    assert "ollama-qwen3" in body["local_only"]
    # Small models need no external provider and run here.
    for path in (
        "/deep-learning/anomalies",
        "/deep-learning/compare/7",
        "/deep-learning/memory/GRU",
        "/deep-learning/range",
        "/coursework/7",
    ):
        assert api["client"].get(base + path, headers=api["a"]).status_code == 200, path
    assert api["client"].get(base + "/deep-learning/compare/9", headers=api["a"]).status_code == 422


@pytest.mark.postgres
def test_lab_text_features_use_gemini_after_authorization(ledger_api, monkeypatch):
    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}/lab"
    api["app"].state.lab = LabLLM(settings(lab_daily_limit=10))
    calls = []

    def handler(request):
        body = json.loads(request.content)
        calls.append(body)
        schema = body["generationConfig"]["responseJsonSchema"]
        if "transcript" in schema["properties"]:
            return httpx.Response(200, json=gemini_reply({"transcript": "мука 4200"}))
        if "goal" in schema["properties"]:
            return httpx.Response(
                200, json=gemini_reply({"goal": "50000", "sales": None, "collection": None})
            )
        if "citations" in schema["properties"]:
            return httpx.Response(200, json=gemini_reply({"answer": "10", "citations": [1]}))
        return httpx.Response(200, json=gemini_reply({"answer": "Предложите набор."}))

    mock_gemini(monkeypatch, handler)
    ask = {"question": "Как продавать больше?", "locale": "ru"}
    assert api["client"].post(base + "/advice", json=ask).status_code == 401
    assert api["client"].post(base + "/advice", json=ask, headers=api["b"]).status_code == 404
    assert calls == []  # Unauthorized callers never reach the provider.
    advice = api["client"].post(base + "/advice", json=ask, headers=api["a"])
    assert advice.status_code == 200 and advice.json()["uses_shop_facts"] is False
    plan = api["client"].post(
        base + "/deep-learning/plan",
        json={"question": "цель 50000 тенге", "locale": "ru"},
        headers=api["a"],
    )
    assert plan.status_code == 200 and plan.json()["goal"] == "50000"
    doc = {
        "question": "Когда урок?",
        "locale": "ru",
        "scope": "text",
        "files": [{"name": "calendar.txt", "text": "Урок в 10."}],
    }
    reply = api["client"].post(base + "/coursework", json=doc, headers=api["a"])
    assert reply.status_code == 200
    assert reply.json()["mode"] == "gemini-3.8-flash" and reply.json()["answer"] == "10"
    audio = api["client"].post(
        base + "/transcribe",
        headers=api["a"],
        data={"locale": "ru"},
        files={"audio": ("a.wav", wav_bytes(), "audio/wav")},
    )
    assert audio.status_code == 200
    assert audio.json() == {"transcript": "мука 4200", "source": "gemini", "external_requests": 1}


@pytest.mark.postgres
def test_gemini_outage_keeps_source_excerpts_and_never_writes_ledger(ledger_api, monkeypatch):
    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}/lab"
    api["app"].state.lab = LabLLM(settings(lab_daily_limit=10))
    mock_gemini(monkeypatch, lambda request: httpx.Response(503))
    doc = {
        "question": "Когда урок?",
        "locale": "ru",
        "scope": "text",
        "files": [{"name": "calendar.txt", "text": "Урок в 10."}],
    }
    reply = api["client"].post(base + "/coursework", json=doc, headers=api["a"])
    assert reply.status_code == 200 and reply.json()["mode"] == "offline"
    assert reply.json()["sources"]
    failure = api["client"].post(
        base + "/advice",
        json={"question": "Как продавать?", "locale": "kk"},
        headers=api["a"],
    )
    assert failure.status_code == 503 and failure.json()["error"]["code"] == "AI_UNAVAILABLE"
