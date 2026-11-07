import json
import sqlite3
import time

import jwt
import pytest

from app.errors import APIError
from tools.local_auth import IdentityStore, LocalSettings, PersistentVerifier

ISSUER = "http://127.0.0.1:4318/auth/v1"
PASSWORD = "only-for-this-unit-test"


def verifier(store):
    return PersistentVerifier(
        LocalSettings(
            _env_file=None,
            supabase_url="http://127.0.0.1:4318",
            jwt_issuer=ISSUER,
            jwt_audience="authenticated",
        ),
        store,
    )


def test_persistent_accounts_signing_key_refresh_rotation_and_logout(tmp_path):
    first = IdentityStore(tmp_path)
    identity = first.register("Test@qadam.local", PASSWORD)
    session = first.session(identity, ISSUER)
    # Reconstruct from disk, as after an application/Windows restart.
    second = IdentityStore(tmp_path)
    assert second.authenticate("test@qadam.local", PASSWORD) == identity
    assert second.authenticate("test@qadam.local", "wrong") is None
    assert str(verifier(second).verify(session["access_token"])) == identity
    renewed = second.session(None, ISSUER, refresh=session["refresh_token"])
    assert renewed["user"]["id"] == identity
    with pytest.raises(APIError):
        second.session(None, ISSUER, refresh=session["refresh_token"])
    second.revoke(identity)
    with pytest.raises(APIError):
        verifier(second).verify(renewed["access_token"])
    with pytest.raises(APIError):
        second.session(None, ISSUER, refresh=renewed["refresh_token"])


@pytest.mark.parametrize(
    "change", ["issuer", "audience", "expired", "role", "session", "signature"]
)
def test_local_auth_never_bypasses_claims_signature_or_revocation(tmp_path, change):
    store = IdentityStore(tmp_path)
    identity = store.register("claims@qadam.local", PASSWORD)
    session = store.session(identity, ISSUER)
    claims = jwt.decode(session["access_token"], options={"verify_signature": False})
    if change == "issuer":
        claims["iss"] = "https://foreign.example/auth/v1"
    elif change == "audience":
        claims["aud"] = "service_role"
    elif change == "expired":
        claims["exp"] = int(time.time()) - 1
    elif change == "role":
        claims["role"] = "anon"
    elif change == "session":
        claims["session_id"] = "forged"
    (tmp_path / "other").mkdir()
    key = store.key if change != "signature" else IdentityStore(tmp_path / "other").key
    token = jwt.encode(claims, key, algorithm="ES256", headers={"kid": store.jwk["kid"]})
    with pytest.raises(APIError):
        verifier(store).verify(token)


def test_password_reset_preserves_identity_and_revokes_sessions(tmp_path):
    store = IdentityStore(tmp_path)
    identity = store.register("reset@qadam.local", PASSWORD)
    session = store.session(identity, ISSUER)
    store.reset_password("reset@qadam.local", "a-new-unit-only-password")
    assert store.authenticate("reset@qadam.local", PASSWORD) is None
    assert store.authenticate("reset@qadam.local", "a-new-unit-only-password") == identity
    with pytest.raises(APIError):
        verifier(store).verify(session["access_token"])
    with pytest.raises(APIError):
        store.session(None, ISSUER, refresh=session["refresh_token"])
    data = (tmp_path / "identities.sqlite3").read_bytes()
    assert PASSWORD.encode() not in data
    assert session["refresh_token"].encode() not in data


def test_signup_validation_duplicate_and_persistent_rate_limit(tmp_path):
    store = IdentityStore(tmp_path)
    for email, password in [(None, PASSWORD), ("bad", PASSWORD), ("a@b", "short")]:
        with pytest.raises(ValueError):
            store.register(email, password)
    store.register("unique@qadam.local", PASSWORD)
    with pytest.raises(sqlite3.IntegrityError):
        store.register("UNIQUE@qadam.local", PASSWORD)
    for _ in range(10):
        assert store.authenticate("unique@qadam.local", "bad") is None
    with pytest.raises(APIError) as error:
        IdentityStore(tmp_path).authenticate("unique@qadam.local", PASSWORD)
    assert error.value.status == 429


def test_runtime_origin_guard_status_and_secret_free_readiness(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from tools.local_app import local_app

    monkeypatch.setenv("QADAM_LOCAL", "1")
    (tmp_path / "runtime.json").write_text(
        json.dumps(
            dict(
                mode="QADAM_LOCAL_DEVELOPMENT",
                database_url=None,
                control_token="unit-secret-not-public",
                source="unit-only",
            )
        )
    )
    with TestClient(local_app(tmp_path), base_url="http://127.0.0.1:4318") as client:
        status = client.get("/local/status")
        assert status.status_code == 503
        assert status.json()["database"] == "DATABASE_UNAVAILABLE"
        assert status.json()["auth"] == "READY"
        assert status.json()["ai"] == "NOT CONFIGURED"
        assert status.json()["voice"] == "NOT CONFIGURED"
        assert "unit-secret" not in status.text
        assert client.get("/local/status", headers={"Host": "evil.example"}).status_code == 400
        assert (
            client.post(
                "/auth/v1/signup", headers={"Origin": "https://evil.example"}, json={}
            ).status_code
            == 403
        )
        assert client.post("/local/shutdown").status_code == 403
        assert client.get("/api/v1/me").status_code == 401
        assert client.get("/api/v1/no-such-path").status_code == 404


def test_local_launcher_reads_private_ai_env_without_provider_calls(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from tools.local_app import local_app

    monkeypatch.setenv("QADAM_LOCAL", "1")
    for name in ("AI_PROVIDER", "AI_API_KEY", "AI_MODEL", "ASSISTANT_ENABLED"):
        monkeypatch.delenv(name, raising=False)
    (tmp_path / "runtime.json").write_text(
        json.dumps(
            dict(
                mode="QADAM_LOCAL_DEVELOPMENT",
                database_url=None,
                control_token="unit-only",
                source="unit-only",
            )
        )
    )
    (tmp_path / "ai.env").write_text(
        "AI_PROVIDER=gemini\nAI_API_KEY=unit-sentinel-never-a-real-key\n"
        "AI_MODEL=gemini-unit-test\nASSISTANT_ENABLED=false\n"
    )
    app = local_app(tmp_path)
    assert app.state.ai.settings.ai_api_key.get_secret_value() == "unit-sentinel-never-a-real-key"
    assert app.state.ai.settings.ai_model == "gemini-unit-test"
    with TestClient(app, base_url="http://127.0.0.1:4318") as client:
        response = client.get("/local/status")
        assert response.json()["ai"] == "CONFIGURED_NOT_LIVE_VERIFIED"
        assert response.json()["assistant"] == "NOT CONFIGURED"
        assert "unit-sentinel" not in response.text
