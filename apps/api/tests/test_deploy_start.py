"""Offline hosting configuration checks. No DB, cloud, Auth, or AI calls."""

import pytest

import deploy_start
from app.config import Settings
from app.errors import APIError
from app.services.ai_provider import ProviderPlan
from app.services.photos import SupabasePhotoStore


def settings(**overrides):
    values = dict(
        database_url="postgresql://runtime:synthetic-private@db.invalid/qadam_staging",
        supabase_url="https://auth-staging.invalid",
        jwt_issuer="https://auth-staging.invalid/auth/v1",
        jwt_audience="authenticated",
        allowed_origins=["https://web-staging.invalid"],
        ai_api_key=None,
        ai_model="",
        ai_provider="gemini",
        openai_api_key=None,
        openai_model="",
        openai_transcription_model="",
        ai_fallback_openai=False,
        assistant_enabled=False,
        storage_service_key=None,
        storage_bucket="",
    )
    values.update(overrides)
    return Settings(_env_file=None, **values)


@pytest.mark.parametrize("provider", ["gemini", "openai"])
def test_manual_only_hosting_has_no_ai_or_storage_requirement(provider):
    assert deploy_start.validate_hosting_settings(settings(ai_provider=provider), "10000") == 10000


@pytest.mark.parametrize(
    ("overrides", "missing"),
    [
        ({"database_url": None}, "DATABASE_URL"),
        ({"allowed_origins": []}, "ALLOWED_ORIGINS"),
        ({"ai_api_key": "synthetic-private"}, "AI_MODEL"),
        ({"ai_model": "gemini-test"}, "AI_API_KEY"),
        ({"assistant_enabled": True}, "AI_API_KEY"),
        ({"assistant_enabled": True, "ai_provider": "openai"}, "OPENAI_API_KEY"),
        ({"ai_fallback_openai": True}, "AI_API_KEY"),
        ({"openai_api_key": "synthetic-private"}, "OPENAI_MODEL"),
        ({"openai_model": "gpt-test"}, "OPENAI_API_KEY"),
        ({"openai_transcription_model": "gpt-test"}, "OPENAI_API_KEY"),
        ({"storage_bucket": "private-photos"}, "STORAGE_SERVICE_KEY"),
        ({"storage_service_key": "synthetic-private"}, "STORAGE_BUCKET"),
    ],
)
def test_incomplete_required_or_optional_config_fails_closed(overrides, missing):
    with pytest.raises(SystemExit, match=missing) as error:
        deploy_start.validate_hosting_settings(settings(**overrides), "10000")
    assert "synthetic-private" not in str(error.value)


@pytest.mark.parametrize(
    "overrides",
    [
        {"supabase_url": ""},
        {"jwt_issuer": "https://different.invalid/auth/v1"},
        {"jwt_audience": ""},
        {"database_url": "sqlite:///synthetic-private"},
    ],
)
def test_manual_mode_keeps_auth_and_postgres_validation(overrides):
    with pytest.raises(SystemExit, match="Invalid database, Auth or PORT") as error:
        deploy_start.validate_hosting_settings(settings(**overrides), "10000")
    assert "synthetic-private" not in str(error.value)


@pytest.mark.parametrize("port", ["0", "65536", "not-a-port"])
def test_invalid_port_is_rejected(port):
    with pytest.raises(SystemExit, match="Invalid database, Auth or PORT"):
        deploy_start.validate_hosting_settings(settings(), port)


def test_complete_optional_settings_are_accepted():
    configured = settings(
        assistant_enabled=True,
        ai_api_key="synthetic-private",
        ai_model="gemini-test",
        ai_fallback_openai=True,
        openai_api_key="synthetic-private",
        openai_model="gpt-test",
        openai_transcription_model="gpt-test",
        storage_service_key="synthetic-private",
        storage_bucket="private-photos",
    )
    assert deploy_start.validate_hosting_settings(configured, "10000") == 10000


def test_startup_only_starts_one_worker_after_validation(monkeypatch):
    calls = []
    monkeypatch.setattr(deploy_start, "Settings", settings)
    monkeypatch.setenv("PORT", "10001")
    monkeypatch.setattr(deploy_start.uvicorn, "run", lambda *a, **kw: calls.append((a, kw)))
    deploy_start.main()
    assert calls == [
        (("app.main:app",), dict(host="0.0.0.0", port=10001, workers=1, access_log=False))
    ]


def test_invalid_settings_never_start_server_or_echo_secret(monkeypatch):
    def invalid_settings():
        raise ValueError("synthetic-private")

    monkeypatch.setattr(deploy_start, "Settings", invalid_settings)
    monkeypatch.setattr(deploy_start.uvicorn, "run", lambda *a, **kw: pytest.fail("started"))
    with pytest.raises(SystemExit, match="Invalid hosting settings") as error:
        deploy_start.main()
    assert "synthetic-private" not in str(error.value)


@pytest.mark.parametrize("provider", ["gemini", "openai"])
def test_unconfigured_ai_is_still_unavailable_without_network(provider):
    adapter = ProviderPlan(settings(ai_provider=provider)).for_request()
    coroutine = adapter.generate(text="sale", locale="ru", audio=None, retry=False)
    try:
        # Configuration must reject before even the first await / network operation.
        with pytest.raises(APIError) as error:
            coroutine.send(None)
    finally:
        coroutine.close()
    assert error.value.status == 503
    assert error.value.code == "AI_UNAVAILABLE"


def test_unconfigured_private_storage_is_unavailable_without_network():
    with pytest.raises(APIError) as error:
        SupabasePhotoStore(settings()).get("synthetic-object")
    assert error.value.status == 503
    assert error.value.code == "STORAGE_UNAVAILABLE"
