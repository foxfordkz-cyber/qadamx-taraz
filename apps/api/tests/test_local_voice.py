"""Offline boundary tests, not evidence of physical microphone recognition."""

import asyncio
from unittest.mock import AsyncMock

import httpx
import pytest

from app.errors import APIError
from app.services.ai import extract
from tools.local_ai import LocalProvider, SpeechOnlyProvider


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
