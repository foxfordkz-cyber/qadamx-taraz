"""Explicit synthetic-only Gemini acceptance; never imported by cloud entrypoint.

The ordinary user's runtime is intentionally ineligible. A durable shared counter
reserves before sending, so failures, concurrent calls and restarts cannot retry
or renew the owner's grant. No ledger access and no provider fallback.
"""

import json
import os
import sqlite3
from pathlib import Path

from app.errors import APIError
from app.services.ai import GeminiProvider
from app.services.assistant import Assistant, ask_gemini, model_payload
from tools.local_ai import WhisperExtractionProvider

MODEL = "gemini-3.5-flash-lite"
RESERVE_MICRO_USD = 30_000


class AcceptanceBudget:
    def __init__(self, home):
        self.path = home / "cloud-budget.sqlite3"
        grant = json.loads((home / "cloud-grant.json").read_text(encoding="utf-8"))
        self.grant_id = grant.get("grant_id", "initial")
        if not isinstance(self.grant_id, str) or not 1 <= len(self.grant_id) <= 80:
            raise ValueError("An explicit owner grant identifier is required")
        calls, micro = grant.get("max_requests"), grant.get("max_micro_usd")
        if type(calls) is not int or not 1 <= calls <= 10:
            raise ValueError("A bounded owner grant is required")
        if type(micro) is not int or not RESERVE_MICRO_USD <= micro <= 300_000:
            raise ValueError("A bounded owner budget is required")
        with sqlite3.connect(self.path) as db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS grants "
                "(id TEXT PRIMARY KEY, calls INTEGER, remaining INTEGER)"
            )
            if db.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='budget'"
            ).fetchone():
                db.execute(
                    "INSERT OR IGNORE INTO grants SELECT 'initial',calls,remaining "
                    "FROM budget WHERE id=1"
                )
            db.execute("INSERT OR IGNORE INTO grants VALUES(?,?,?)", (self.grant_id, calls, micro))

    def reserve(self):
        with sqlite3.connect(self.path, timeout=5) as db:
            db.execute("BEGIN IMMEDIATE")
            changed = db.execute(
                "UPDATE grants SET calls=calls-1,remaining=remaining-? "
                "WHERE id=? AND calls>0 AND remaining>=?",
                (RESERVE_MICRO_USD, self.grant_id, RESERVE_MICRO_USD),
            ).rowcount
            if changed != 1:
                raise APIError(429, "LOCAL_AI_LIMIT", "Approved local AI budget exhausted")

    def remaining(self):
        with sqlite3.connect(self.path) as db:
            calls, micro = db.execute(
                "SELECT calls,remaining FROM grants WHERE id=?", (self.grant_id,)
            ).fetchone()
        return min(calls, micro // RESERVE_MICRO_USD)


class BoundedPlan:
    def __init__(self, settings, budget):
        self.settings, self.budget = settings, budget

    def for_request(self):
        return BoundedGemini(self.settings, self.budget)


class BoundedGemini:
    max_attempts = 1

    def __init__(self, settings, budget):
        self.provider, self.budget = GeminiProvider(settings), budget

    async def generate(self, *, text, audio, locale, retry):
        # Only the local Whisper transcript can leave the device, never audio.
        if audio is not None or not isinstance(text, str) or len(text) > 4000 or retry:
            raise APIError(503, "AI_UNAVAILABLE", "Invalid acceptance input")
        self.budget.reserve()
        return await self.provider.generate(text=text, audio=None, locale=locale, retry=False)


class BoundedAssistant(Assistant):
    """Budget failures must reach the UI, not become a generic facts fallback."""

    def __init__(self, settings, budget):
        super().__init__(settings, generate=ask_gemini)
        self.enabled = True
        self.local_budget = budget

    async def answer(self, *, question, facts, days, locale, shop):
        payload = model_payload(question, facts, days, locale)
        if len(payload.encode("utf-8")) > 16_000:
            raise APIError(503, "AI_UNAVAILABLE", "Acceptance input too large")
        self.local_budget.reserve()
        return await super().answer(
            question=question, facts=facts, days=days, locale=locale, shop=shop
        )


def configure(home: Path, root: Path, settings):
    accepted = os.environ.get("QADAM_ACCEPTANCE_HOME")
    if not accepted or Path(accepted).resolve() != home.resolve():
        raise ValueError("Cloud acceptance requires a separate synthetic runtime")
    if not home.resolve().is_relative_to((root / "tmp").resolve()):
        raise ValueError("Cloud acceptance must stay inside ignored tmp")
    if settings.ai_provider != "gemini" or settings.ai_model != MODEL or not settings.ai_api_key:
        raise ValueError("Configure the verified Gemini acceptance model")
    if settings.ai_fallback_openai:
        raise ValueError("Provider fallback is not permitted")
    budget = AcceptanceBudget(home)

    assistant = BoundedAssistant(settings, budget)
    return WhisperExtractionProvider(home, BoundedPlan(settings, budget)), assistant
