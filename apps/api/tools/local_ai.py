"""Opt-in real, free, loopback inference. Never imported by production entrypoint.

Uses existing extraction grounding and read-only fact-binding validation. No
ledger/session/DB access, tool calls, remote fallback or automatic model download.
"""

import asyncio
import json
import os
import subprocess
import sys
from pathlib import Path

import httpx

from app.errors import APIError
from app.services.ai import SYSTEM_PROMPT, Extraction
from app.services.assistant_structured import INSTRUCTIONS, OUTPUT_SCHEMA
from app.services.strict_json import strict_json_object

OLLAMA = "http://127.0.0.1:11435"
MODEL = "qwen3:0.6b"


class LocalProvider:
    max_attempts = 1

    def __init__(self, home: Path, *, transport=None):
        self.home = home
        self.transport = transport
        self.lock = asyncio.Lock()

    async def chat(self, instructions, payload, schema):
        async with httpx.AsyncClient(
            timeout=24, follow_redirects=False, trust_env=False, transport=self.transport
        ) as client:
            response = await client.post(
                OLLAMA + "/api/chat",
                json={
                    "model": MODEL,
                    "stream": False,
                    "think": False,
                    "keep_alive": 0,
                    "messages": [
                        {"role": "system", "content": instructions},
                        {"role": "user", "content": payload},
                    ],
                    "format": schema,
                    "options": {
                        "temperature": 0,
                        "num_ctx": 2048,
                        "num_predict": 512,
                        "num_thread": 4,
                        "num_gpu": 0,
                        "seed": 0,
                    },
                },
            )
            response.raise_for_status()
        body = strict_json_object(response.content)
        if body.get("done") is not True or body.get("done_reason") != "stop":
            raise ValueError("Incomplete local generation")
        raw = body.get("message", {}).get("content")
        if not isinstance(raw, str) or len(raw) > 32000:
            raise ValueError("Invalid local model envelope")
        return strict_json_object(raw)

    async def transcribe(self, audio, locale):
        python = self.home / "asr-venv/Scripts/python.exe"
        if not python.is_file() or not (self.home / "models/whisper-base/model.bin").is_file():
            raise APIError(
                503, "AI_UNAVAILABLE", "Local ASR is not installed; use text/manual input"
            )
        process = await asyncio.create_subprocess_exec(
            sys._base_executable if os.name == "nt" else str(python),
            "-I",
            str(Path(__file__).with_name("local_transcribe.py")),
            locale,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            env={**os.environ, "HF_HUB_OFFLINE": "1", "HF_HUB_DISABLE_TELEMETRY": "1"},
        )
        try:
            output, _ = await process.communicate(audio)
        except BaseException:
            if process.returncode is None:
                process.kill()
                await process.wait()
            raise
        if process.returncode or len(output) > 32000:
            raise ValueError("Local ASR failed")
        result = strict_json_object(output)
        text = result.get("text")
        if not isinstance(text, str) or not 0 < len(text.strip()) <= 4000:
            raise ValueError("No usable local transcript")
        return text.strip()

    async def generate(self, *, text, audio, locale, retry):
        async with self.lock:
            if audio is not None:
                text = await self.transcribe(audio, locale)
            result = await self.chat(
                SYSTEM_PROMPT,
                json.dumps({"locale": locale, "text": text}, ensure_ascii=False),
                Extraction.model_json_schema(),
            )
            # Neither local LLM nor cloud LLM may rewrite authoritative input/STT.
            result["transcript"] = text
            return json.dumps(result, ensure_ascii=False)

    async def assistant(self, settings, payload):
        async with self.lock:
            result = await self.chat(INSTRUCTIONS, payload, OUTPUT_SCHEMA)
            return json.dumps(result, ensure_ascii=False)


class SpeechOnlyProvider(LocalProvider):
    """Real ASR, explicitly no transaction extraction or invented field values."""

    async def generate(self, *, text, audio, locale, retry):
        if audio is None:
            raise APIError(
                503, "AI_UNAVAILABLE", "Text extraction is not configured; use manual input"
            )
        async with self.lock:
            transcript = await self.transcribe(audio, locale)
        return Extraction(
            transcript=transcript,
            kind="unknown",
            customer_query=None,
            description=None,
            total_minor=None,
            received_minor=None,
            amount_minor=None,
            payment_status="unknown",
            total_evidence=None,
            payment_evidence=None,
            amount_evidence=None,
            uncertain_fields=[
                "kind",
                "customer_query",
                "total_minor",
                "received_minor",
                "amount_minor",
                "description",
            ],
        ).model_dump_json()


class WhisperExtractionProvider(LocalProvider):
    """Local speech recognition followed by the existing configured text adapter.

    One request-scoped provider preserves fallback/deadline state. The normalized
    recording never leaves this laptop; only its transcript reaches the provider.
    Outer extract() retains its deadline and all existing factual validation.
    """

    def __init__(self, home, plan):
        super().__init__(home)
        self.plan = plan

    def for_request(self):
        return WhisperExtractionRequest(self, self.plan.for_request())


class WhisperExtractionRequest:
    max_attempts = 1  # No additional paid parsing retries in this local bridge.

    def __init__(self, speech, provider):
        self.speech, self.provider = speech, provider

    async def generate(self, *, text, audio, locale, retry):
        if audio is not None:
            async with self.speech.lock:
                text = await self.speech.transcribe(audio, locale)
        raw = await self.provider.generate(text=text, audio=None, locale=locale, retry=False)
        data = strict_json_object(raw)
        # Audio requests have no authoritative text in outer extract(). Pin STT
        # here so a provider cannot replace what the user actually said.
        data["transcript"] = text
        return json.dumps(data, ensure_ascii=False)
