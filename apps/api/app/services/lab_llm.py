"""Hosted Gemini helper for the lab tools: research assistant, plan reading, advice, speech.

Replaces the local-only Ollama (Qwen3) and Whisper runtimes on the public deployment. Every call
goes to the fixed Gemini host with the key in a header; there is no tool use, file storage, URL
fetching or conversation storage. Transient provider overload (429/500/503/504) gets quick retries
inside one overall deadline. Text, audio and answers are never logged.
"""

import asyncio
import base64
import json

import httpx

from app.config import Settings
from app.errors import APIError
from app.services.assistant import DailyLimit
from app.services.strict_json import strict_json_object

TRANSIENT_STATUSES = {429, 500, 503, 504}
ATTEMPTS = 3
BACKOFF = 0.7  # seconds, doubled per retry
ATTEMPT_TIMEOUT = 12
DEADLINE = 30
BLOCKED_REASONS = {"SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"}
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

TRANSCRIBE_PROMPT = (
    "Transcribe the speech exactly as spoken, in Russian or Kazakh (keep the speaker's language, "
    "do not translate). Keep names and numbers as spoken. Do not add, summarise or answer. "
    'Return JSON {"transcript": string}; use an empty string if there is no speech.'
)
TRANSCRIPT_SCHEMA = {
    "type": "object",
    "properties": {"transcript": {"type": "string"}},
    "required": ["transcript"],
}


PHOTO_PROMPT = (
    "The image is a photo from a small shop in Kazakhstan: a receipt, an invoice or a handwritten "
    "page of a sales/debt notebook. Copy the sales, payments and debts it shows as plain text, "
    "one operation per line, in the original Russian or Kazakh, e.g. 'Айгерим мука 3 мешка 4200, "
    "отдала 2200'. Keep names, items and numbers exactly as written; write '?' for unreadable "
    "parts. Do not add, guess, total or translate. If there are no such records, return an empty "
    'text. Return JSON {"text": string, "kind": "receipt" | "notebook" | "other"}.'
)
PHOTO_SCHEMA = {
    "type": "object",
    "properties": {
        "text": {"type": "string"},
        "kind": {"type": "string", "enum": ["receipt", "notebook", "other"]},
    },
    "required": ["text", "kind"],
}


class LabLLM:
    """One per process. `limit` is a per-user soft daily budget (resets on restart)."""

    def __init__(self, settings: Settings):
        self.key = settings.ai_api_key
        self.model = settings.ai_model
        self.limit = DailyLimit(settings.lab_daily_limit, "LAB_LIMIT")
        self.daily = settings.lab_daily_limit

    @property
    def available(self) -> bool:
        return bool(self.key and self.model)

    async def _call(
        self,
        user_id,
        *,
        system,
        parts,
        schema,
        temperature,
        max_tokens,
        history=(),
        limit=None,
    ):
        if not self.available:
            raise APIError(503, "AI_UNAVAILABLE", "Gemini is not configured on this server")
        (limit or self.limit).take(user_id)
        config = {
            "temperature": temperature,
            "maxOutputTokens": max_tokens,
            "responseMimeType": "application/json",
            "responseJsonSchema": schema,
        }
        if self.model in {"gemini-3.6-flash", "gemini-3.8-flash"}:
            config["thinkingConfig"] = {"thinkingLevel": "low"}
        payload = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [
                *({"role": role, "parts": [{"text": text}]} for role, text in history),
                {"role": "user", "parts": parts},
            ],
            "generationConfig": config,
        }
        try:
            async with asyncio.timeout(DEADLINE):
                response = await self._post(payload)
            body = strict_json_object(response.content)
            if (body.get("promptFeedback") or {}).get("blockReason"):
                raise APIError(422, "AI_BLOCKED", "The provider declined this request")
            candidate = body["candidates"][0]
            if candidate.get("finishReason") in BLOCKED_REASONS:
                raise APIError(422, "AI_BLOCKED", "The provider declined this request")
            if candidate.get("finishReason") != "STOP":
                raise ValueError("Incomplete generation")
            text = "".join(
                p.get("text", "") for p in candidate["content"]["parts"] if not p.get("thought")
            )
            if not text.strip():
                raise ValueError("Empty generation")
            return text
        except (TimeoutError, httpx.TimeoutException):
            raise APIError(504, "AI_TIMEOUT", "AI timed out; your text is kept") from None
        except httpx.HTTPStatusError as error:
            quota = error.response.status_code == 429
            code = "AI_QUOTA_EXCEEDED" if quota else "AI_UNAVAILABLE"
            raise APIError(503, code, "AI provider unavailable") from None
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError, AttributeError):
            raise APIError(503, "AI_INVALID_RESPONSE", "No usable model output") from None

    async def _post(self, payload):
        url = ENDPOINT.format(model=self.model)
        headers = {"x-goog-api-key": self.key.get_secret_value()}
        for attempt in range(ATTEMPTS):
            last = attempt + 1 == ATTEMPTS
            try:
                async with httpx.AsyncClient(
                    timeout=ATTEMPT_TIMEOUT, follow_redirects=False
                ) as client:
                    response = await client.post(url, headers=headers, json=payload)
            except httpx.TimeoutException:
                if last:
                    raise
                await asyncio.sleep(BACKOFF * 2**attempt)
                continue
            if response.status_code in TRANSIENT_STATUSES and not last:
                await asyncio.sleep(BACKOFF * 2**attempt)
                continue
            response.raise_for_status()
            return response

    async def json_text(self, user_id, *, system, user, schema, max_tokens=1024):
        """Structured answer as raw JSON text; callers validate it."""
        return await self._call(
            user_id,
            system=system,
            parts=[{"text": user}],
            schema=schema,
            temperature=0.2,
            max_tokens=max_tokens,
        )

    def generator(self, user_id):
        """Same shape as the local Ollama generator: messages -> (model name, text)."""

        async def generate(messages, *, structured):
            system = next(m["content"] for m in messages if m["role"] == "system")
            user = next(m["content"] for m in messages if m["role"] == "user")
            if structured:
                schema = {
                    "type": "object",
                    "properties": {
                        "answer": {"type": "string"},
                        "citations": {"type": "array", "items": {"type": "integer"}},
                    },
                    "required": ["answer", "citations"],
                }
                text = await self.json_text(
                    user_id, system=system, user=user, schema=schema, max_tokens=700
                )
                return self.model, text
            schema = {
                "type": "object",
                "properties": {"answer": {"type": "string"}},
                "required": ["answer"],
            }
            text = await self.json_text(
                user_id, system=system, user=user, schema=schema, max_tokens=700
            )
            answer = strict_json_object(text).get("answer")
            if not isinstance(answer, str) or not answer.strip():
                raise ValueError("Empty generation")
            return self.model, answer.strip()

        return generate

    async def ask(self, user_id, *, system, user, schema, max_tokens=300):
        return await self.json_text(
            user_id, system=system, user=user, schema=schema, max_tokens=max_tokens
        )

    async def transcribe(self, user_id, wav: bytes, locale: str) -> str:
        hint = {"ru": "Language: Russian.", "kk": "Language: Kazakh."}.get(locale, "")
        parts = [
            {"text": json.dumps({"hint": hint}, ensure_ascii=False)},
            {"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(wav).decode()}},
        ]
        text = await self._call(
            user_id,
            system=TRANSCRIBE_PROMPT,
            parts=parts,
            schema=TRANSCRIPT_SCHEMA,
            temperature=0,
            max_tokens=1024,
        )
        transcript = strict_json_object(text).get("transcript")
        if not isinstance(transcript, str):
            raise APIError(503, "AI_INVALID_RESPONSE", "No usable transcript")
        return transcript.strip()

    async def read_photo(self, user_id, image: bytes, mime: str) -> tuple[str, str]:
        """Text of a receipt/notebook photo for the seller to check. Nothing is stored."""
        parts = [
            {"text": "Read the records in this photo."},
            {"inlineData": {"mimeType": mime, "data": base64.b64encode(image).decode()}},
        ]
        text = await self._call(
            user_id,
            system=PHOTO_PROMPT,
            parts=parts,
            schema=PHOTO_SCHEMA,
            temperature=0,
            max_tokens=1024,
        )
        data = strict_json_object(text)
        value, kind = data.get("text"), data.get("kind")
        if not isinstance(value, str) or kind not in ("receipt", "notebook", "other"):
            raise APIError(503, "AI_INVALID_RESPONSE", "No usable photo text")
        return value.strip()[:2000], kind
