"""Offline boundary tests, not evidence of physical microphone recognition."""

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest

from app.assistant_schemas import AssistantFact
from app.errors import APIError
from app.services.ai import extract
from tools.local_ai import (
    LocalFactsAssistant,
    LocalProvider,
    LocalRuleProvider,
    SpeechOnlyProvider,
)


def test_speech_only_never_invents_transaction_fields(tmp_path, monkeypatch):
    provider = SpeechOnlyProvider(tmp_path)
    # Stub boundary only: actual Whisper acceptance is separately documented.
    transcribe = AsyncMock(return_value="Асқарға 5000 теңгеге саттым, 2000 төледі")
    monkeypatch.setattr(provider, "transcribe", transcribe)
    chat = AsyncMock(side_effect=AssertionError("Speech-only mode must never call an LLM"))
    monkeypatch.setattr(provider, "chat", chat)
    result = asyncio.run(extract(provider, audio=b"stub-boundary", locale="kk"))
    assert result.transcript == transcribe.return_value
    assert result.kind == "unknown"
    assert result.total_minor is result.received_minor is result.amount_minor is None
    assert result.customer_query is result.description is None
    assert result.payment_status == "unknown"
    assert "kind" in result.uncertain_fields
    chat.assert_not_called()


def test_speech_only_text_and_missing_model_fail_explicitly(tmp_path):
    provider = SpeechOnlyProvider(tmp_path)
    for kwargs in ({"text": "Продажа 3000"}, {"audio": b"stub"}):
        with pytest.raises(APIError) as error:
            asyncio.run(extract(provider, **kwargs))
        assert error.value.code == "AI_UNAVAILABLE"
        assert error.value.status == 503


def test_cancelled_asr_worker_is_killed_and_reaped(tmp_path, monkeypatch):
    (tmp_path / "asr-venv/Scripts").mkdir(parents=True)
    (tmp_path / "asr-venv/Scripts/python.exe").touch()
    (tmp_path / "models/whisper-base").mkdir(parents=True)
    (tmp_path / "models/whisper-base/model.bin").touch()

    class Worker:
        returncode = None
        killed = False
        reaped = False

        async def communicate(self, audio):
            raise asyncio.CancelledError

        def kill(self):
            self.killed = True

        async def wait(self):
            self.reaped = True
            self.returncode = -1

    worker = Worker()
    monkeypatch.setattr(asyncio, "create_subprocess_exec", AsyncMock(return_value=worker))
    with pytest.raises(asyncio.CancelledError):
        asyncio.run(LocalProvider(tmp_path).transcribe(b"stub", "ru"))
    assert worker.killed and worker.reaped


@pytest.mark.parametrize(
    "envelope",
    [
        '{"done":true,"done_reason":"length","message":{"content":"{}"}}',
        '{"done":true,"done_reason":"stop","message":{"content":"{\\"kind\\":1,\\"kind\\":2}"}}',
    ],
)
def test_experimental_llm_rejects_truncation_and_duplicate_keys(tmp_path, envelope):
    def reply(request):
        assert str(request.url) == "http://127.0.0.1:11435/api/chat"
        return httpx.Response(200, content=envelope)

    provider = LocalProvider(tmp_path, transport=httpx.MockTransport(reply))
    with pytest.raises(ValueError):
        asyncio.run(provider.chat("unit", "unit", {}))


def test_whisper_cloud_bridge_sends_only_authoritative_text(tmp_path):
    import json
    from types import SimpleNamespace

    from test_ai import TEXT, VALID

    from tools.local_ai import WhisperExtractionProvider

    cloud = SimpleNamespace(
        generate=AsyncMock(return_value=json.dumps({**VALID, "transcript": "forged"}))
    )
    bridge = WhisperExtractionProvider(tmp_path, SimpleNamespace(for_request=lambda: cloud))
    bridge.transcribe = AsyncMock(return_value=TEXT)
    result = asyncio.run(extract(bridge, audio=b"unit-audio", locale="ru"))
    assert result.transcript == TEXT
    assert (result.total_minor, result.received_minor) == (300000, 100000)
    cloud.generate.assert_awaited_once_with(text=TEXT, audio=None, locale="ru", retry=False)


def test_whisper_failure_never_calls_cloud(tmp_path):
    from types import SimpleNamespace

    from tools.local_ai import WhisperExtractionProvider

    cloud = SimpleNamespace(generate=AsyncMock())
    bridge = WhisperExtractionProvider(tmp_path, SimpleNamespace(for_request=lambda: cloud))
    bridge.transcribe = AsyncMock(side_effect=ValueError("no speech"))
    with pytest.raises(APIError):
        asyncio.run(extract(bridge, audio=b"unit-audio"))
    cloud.generate.assert_not_awaited()


@pytest.mark.parametrize(
    ("text", "customer", "total", "received"),
    [
        ("Асқарға 5000 теңгеге саттым, 2000 төледі", "Асқар", 500000, 200000),
        ("Марат взял на 7000, заплатил 3000", "Марат", 700000, 300000),
        ("Асанға 4500-ге бердім, 1500 оплатил", "Асан", 450000, 150000),
        (
            "Асқарға үш мың теңгеге тауар бердім, мыңын төледі",
            "Асқар",
            300000,
            100000,
        ),
    ],
)
def test_local_rules_extract_supported_ru_kk_sales(tmp_path, text, customer, total, received):
    result = asyncio.run(extract(LocalRuleProvider(tmp_path), text=text, locale="auto"))
    assert result.kind == "sale"
    assert result.customer_query == customer
    assert (result.total_minor, result.received_minor) == (total, received)
    assert result.payment_status == "partial"


def test_local_rules_keep_unknown_payment_and_contradictions_for_confirmation(tmp_path):
    missing = asyncio.run(
        extract(
            LocalRuleProvider(tmp_path),
            text="Ерланға екі мың теңгеге саттым, остальное потом",
            locale="auto",
        )
    )
    assert missing.kind == "sale"
    assert missing.total_minor == 200000
    assert missing.received_minor is None
    assert missing.payment_status == "unknown"
    assert "received_minor" in missing.uncertain_fields

    conflict = asyncio.run(
        extract(
            LocalRuleProvider(tmp_path),
            text="Марат взял на 3000, заплатил 7000",
            locale="ru",
        )
    )
    assert conflict.total_minor == 300000
    assert conflict.received_minor is None
    assert "received_minor" in conflict.uncertain_fields


def test_local_rules_prepare_repayment_but_never_choose_a_debt(tmp_path):
    result = asyncio.run(
        extract(
            LocalRuleProvider(tmp_path),
            text="Асқар 500 теңге қайтарды",
            locale="kk",
        )
    )
    assert result.kind == "repayment"
    assert result.customer_query == "Асқар"
    assert result.amount_minor == 50000
    assert result.total_minor is result.received_minor is None


def _assistant_facts():
    values = {
        "sales": 700000,
        "sales_previous": 0,
        "sales_change": 700000,
        "receipts": 300000,
        "outstanding": 400000,
        "today_sales": 700000,
        "today_receipts": 300000,
    }
    facts = [AssistantFact(key=key, label=key, value_minor=value) for key, value in values.items()]
    facts += [
        AssistantFact(key="debtors", label="debtors", count=1),
        AssistantFact(key="sales_count", label="sales_count", count=1),
        AssistantFact(
            key="debtor",
            label="Асқар",
            value_minor=400000,
            customer_id=uuid4(),
        ),
    ]
    return facts


def test_local_rules_do_not_treat_negated_payment_as_receipt(tmp_path):
    result = asyncio.run(
        extract(LocalRuleProvider(tmp_path), text="Продал Марату за 7000, не получил 3000")
    )
    assert result.received_minor is None
    assert "received_minor" in result.uncertain_fields
    result = asyncio.run(extract(LocalRuleProvider(tmp_path), text="Не продал Марату за 7000"))
    assert result.kind == "unknown"


def test_local_facts_do_not_match_customer_name_prefix():
    from tools.local_ai import local_facts_answer

    facts = _assistant_facts()
    facts.append(
        AssistantFact(key="debtor", label="Асқарбек", value_minor=20000, customer_id=uuid4())
    )
    answer, _ = local_facts_answer("Асқарбектің қарызы қанша?", facts, 7, "kk", "Test")
    assert "200 ₸" in answer and "нақтылаңыз" not in answer


def test_local_facts_respect_kazakh_period_and_ambiguous_customer():
    from tools.local_ai import local_facts_answer

    facts = _assistant_facts()
    next(f for f in facts if f.key == "today_receipts").value_minor = 10000
    answer, _ = local_facts_answer("Соңғы жеті күнде қанша ақша түсті?", facts, 7, "kk", "Test")
    assert "3 000" in answer and "7" in answer and "Бүгін" not in answer
    facts.append(AssistantFact(key="debtor", label="Асқар", value_minor=10000, customer_id=uuid4()))
    answer, _ = local_facts_answer("Асқар қанша қарыз?", facts, 7, "kk", "Test")
    assert "нақтылаңыз" in answer
    assert "4 000" not in answer


@pytest.mark.parametrize(
    ("question", "locale", "expected"),
    [
        ("Бүгін қанша саттым?", "kk", "7 000"),
        ("Қанша ақша түсті?", "kk", "3 000"),
        ("Асқардың қарызы қанша?", "kk", "4 000"),
        ("Кімнің қарызы көп?", "kk", "Асқар"),
    ],
)
def test_local_assistant_answers_only_from_server_facts(question, locale, expected):
    service = LocalFactsAssistant(
        SimpleNamespace(assistant_enabled=False, assistant_daily_limit=10, ai_provider="gemini")
    )
    answer, _actions, source = asyncio.run(
        service.answer(
            question=question,
            facts=_assistant_facts(),
            days=7,
            locale=locale,
            shop="Local shop",
        )
    )
    assert expected in answer
    assert source == "facts"
