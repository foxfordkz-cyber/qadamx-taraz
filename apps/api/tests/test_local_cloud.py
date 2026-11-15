"""Offline safety tests: these do not call Gemini or prove model quality."""

import asyncio
import json
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.errors import APIError
from tools.local_cloud import AcceptanceBudget, BoundedGemini, configure


def grant(home, calls=1, micro=30_000):
    (home / "cloud-grant.json").write_text(
        json.dumps({"max_requests": calls, "max_micro_usd": micro})
    )
    return AcceptanceBudget(home)


def test_shared_budget_is_atomic_and_persists_after_restart(tmp_path):
    budget = grant(tmp_path)

    def take(_):
        try:
            budget.reserve()
            return True
        except APIError:
            return False

    with ThreadPoolExecutor(max_workers=8) as pool:
        assert sum(pool.map(take, range(12))) == 1
    # Neither a restart nor changing the grant file silently renews this grant.
    grant(tmp_path, 3, 100_000)
    with pytest.raises(APIError):
        AcceptanceBudget(tmp_path).reserve()


def test_old_exhausted_grant_is_not_renewed_by_schema_upgrade(tmp_path):
    with sqlite3.connect(tmp_path / "cloud-budget.sqlite3") as db:
        db.execute("CREATE TABLE budget(id INTEGER PRIMARY KEY,calls INTEGER,remaining INTEGER)")
        db.execute("INSERT INTO budget VALUES(1,0,0)")
    budget = grant(tmp_path)
    assert budget.remaining() == 0
    with pytest.raises(APIError):
        budget.reserve()


def test_timeout_spends_reserved_request_and_never_retries(tmp_path):
    settings = SimpleNamespace(ai_model="gemini-3.5-flash-lite", ai_api_key=None)
    provider = BoundedGemini(settings, grant(tmp_path))
    provider.provider.generate = AsyncMock(side_effect=TimeoutError)
    with pytest.raises(TimeoutError):
        asyncio.run(provider.generate(text="Synthetic", audio=None, locale="ru", retry=False))
    with pytest.raises(APIError):
        asyncio.run(provider.generate(text="Synthetic", audio=None, locale="ru", retry=False))
    provider.provider.generate.assert_awaited_once()


def test_raw_audio_and_parse_retry_do_not_leave_device(tmp_path):
    settings = SimpleNamespace(ai_model="gemini-3.5-flash-lite", ai_api_key=None)
    provider = BoundedGemini(settings, grant(tmp_path))
    provider.provider.generate = AsyncMock()
    for audio, retry in [(b"audio", False), (None, True)]:
        with pytest.raises(APIError):
            asyncio.run(provider.generate(text="Synthetic", audio=audio, locale="ru", retry=retry))
    provider.provider.generate.assert_not_called()
    provider.budget.reserve()  # Invalid input did not spend a request.


def test_cloud_mode_rejects_user_runtime_and_fallback(tmp_path, monkeypatch):
    monkeypatch.delenv("QADAM_ACCEPTANCE_HOME", raising=False)
    with pytest.raises(ValueError, match="separate synthetic"):
        configure(tmp_path, tmp_path, SimpleNamespace())
    home = tmp_path / "tmp" / "acceptance"
    home.mkdir(parents=True)
    monkeypatch.setenv("QADAM_ACCEPTANCE_HOME", str(home))
    with pytest.raises(ValueError, match="fallback"):
        configure(
            home,
            tmp_path,
            SimpleNamespace(
                ai_provider="gemini",
                ai_model="gemini-3.5-flash-lite",
                ai_api_key="unit-only",
                ai_fallback_openai=True,
            ),
        )
