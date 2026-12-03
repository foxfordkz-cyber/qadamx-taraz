"""Hosting entry point: validate configuration, never migrate or seed."""

import os

import uvicorn

from app.config import Settings


def validate_hosting_settings(settings: Settings, port_value: str) -> int:
    """Validate configuration only; no network, migrations, seeds, or provider calls.

    Manual bookkeeping needs DB, Auth and CORS. AI and private photos are optional,
    but supplying part of their configuration must still fail closed at startup.
    """
    required = ["database_url", "allowed_origins"]
    if (
        settings.ai_api_key
        or settings.ai_model
        or (settings.ai_provider == "gemini" and settings.assistant_enabled)
        or (settings.ai_provider == "gemini" and settings.ai_fallback_openai)
    ):
        required.extend(["ai_api_key", "ai_model"])
    if (
        settings.openai_api_key
        or settings.openai_model
        or settings.openai_transcription_model
        or (settings.ai_provider == "openai" and settings.assistant_enabled)
        or settings.ai_fallback_openai
    ):
        required.extend(["openai_api_key", "openai_model", "openai_transcription_model"])
    if settings.storage_service_key or settings.storage_bucket:
        required.extend(["storage_service_key", "storage_bucket"])
    missing = [name.upper() for name in required if not getattr(settings, name)]
    if missing:
        raise SystemExit("Missing hosting settings: " + ", ".join(missing))
    # Report invalid configuration without printing connection strings or secrets.
    try:
        settings.postgres_url()
        settings.jwks_url()
        port = int(port_value)
        if not 1 <= port <= 65535:
            raise ValueError("invalid port")
    except Exception:
        raise SystemExit("Invalid database, Auth or PORT configuration") from None
    return port


def main():
    try:
        settings = Settings()
    except Exception:
        raise SystemExit("Invalid hosting settings; inspect names/formats privately") from None
    port = validate_hosting_settings(settings, os.environ.get("PORT", "10000"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, workers=1, access_log=False)


if __name__ == "__main__":
    main()
