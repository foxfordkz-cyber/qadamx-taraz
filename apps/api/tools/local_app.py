"""Dedicated LOCAL DEVELOPMENT entrypoint; real application, no test fixtures."""

import hashlib
import json
import os
import sqlite3
import subprocess
from pathlib import Path

from fastapi import Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from sqlalchemy import text

from app.main import create_app
from tools.local_auth import IdentityStore, LocalSettings, PersistentVerifier

ORIGIN = "http://127.0.0.1:4318"
ROOT = Path(__file__).resolve().parents[3]


def local_app(home: Path):
    config = json.loads((home / "runtime.json").read_text())
    if config.get("mode") != "QADAM_LOCAL_DEVELOPMENT" or os.environ.get("QADAM_LOCAL") != "1":
        raise RuntimeError("Use START_QADAM.cmd; this is not a deployment entrypoint")
    try:
        source = subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            cwd=ROOT,
            text=True,
            stderr=subprocess.DEVNULL,
            timeout=5,
        ).strip()
        dirty = bool(
            subprocess.check_output(
                ["git", "status", "--porcelain"],
                cwd=ROOT,
                text=True,
                stderr=subprocess.DEVNULL,
                timeout=5,
            ).strip()
        )
    except (OSError, subprocess.SubprocessError):
        source, dirty = "UNVERIFIED", None
    settings = LocalSettings(
        _env_file=home / "ai.env",
        database_url=config["database_url"],
        supabase_url=ORIGIN,
        jwt_issuer=ORIGIN + "/auth/v1",
        jwt_audience="authenticated",
        allowed_origins=[ORIGIN],
        livestock_demo_mode=False,
    )
    app = create_app(settings)
    local_rules = False
    cloud_acceptance = False
    local_config = home / "local-ai.json"
    if local_config.is_file():
        voice = json.loads(local_config.read_text(encoding="utf-8"))
        if voice.get("mode") == "gemini_acceptance":
            from tools.local_cloud import configure

            app.state.ai, app.state.assistant = configure(home, ROOT, settings)
            cloud_acceptance = True
        if (
            voice.get("mode") == "speech_only"
            and (home / "asr-venv/Scripts/python.exe").is_file()
            and (home / "models/whisper-base/model.bin").is_file()
        ):
            from tools.local_ai import LocalFactsAssistant, LocalRuleProvider

            # Local mode never activates a stored external key implicitly. Voice
            # stays on-device and the assistant only words server-calculated facts.
            app.state.ai = LocalRuleProvider(home)
            app.state.assistant = LocalFactsAssistant(settings)
            local_rules = True
    store = IdentityStore(home)
    from tools.local_ai_routes import router_for

    app.include_router(
        router_for(home, settings, getattr(app.state.assistant, "local_budget", None))
    )
    app.state.verifier = PersistentVerifier(settings, store)
    app.state.local_store = store
    for middleware in app.user_middleware:
        if "allow_headers" in middleware.kwargs:
            middleware.kwargs["allow_headers"] += [
                "apikey",
                "x-client-info",
                "x-supabase-api-version",
            ]

    @app.middleware("http")
    async def loopback_only(request, call_next):
        # Defend DNS rebinding and cross-site writes; forwarded headers are not trusted.
        if request.headers.get("host") != "127.0.0.1:4318":
            return JSONResponse({"error": "Use " + ORIGIN}, 400)
        if request.headers.get("origin") not in {None, ORIGIN}:
            return JSONResponse({"error": "Foreign origin is forbidden"}, 403)
        if request.headers.get("sec-fetch-site") == "cross-site":
            return JSONResponse({"error": "Cross-site access forbidden"}, 403)
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response

    async def body(request):
        if len(await request.body()) > 4096:
            raise ValueError("Request too large")
        value = await request.json()
        if not isinstance(value, dict):
            raise ValueError("Object required")
        return value

    def auth_error(message="Неверная почта или пароль", code="invalid_credentials", status=400):
        return JSONResponse(
            {"error": "invalid_grant", "error_description": message, "msg": message, "code": code},
            status,
        )

    @app.get("/auth/v1/.well-known/jwks.json", include_in_schema=False)
    def jwks():
        return {"keys": [store.jwk]}

    @app.post("/auth/v1/signup", include_in_schema=False)
    async def signup(request: Request):
        try:
            data = await body(request)
            identity = store.register(data.get("email"), data.get("password"))
            return store.session(identity, settings.jwt_issuer)
        except ValueError as error:
            return auth_error(str(error), "validation_failed")
        except sqlite3.IntegrityError:
            return auth_error("Локальный аккаунт уже существует", "user_already_exists", 422)

    @app.post("/auth/v1/token", include_in_schema=False)
    async def token(request: Request):
        try:
            data = await body(request)
        except ValueError:
            return auth_error("Invalid request", "validation_failed")
        if request.query_params.get("grant_type") == "refresh_token":
            refresh = data.get("refresh_token")
            if not isinstance(refresh, str) or len(refresh) > 512:
                return auth_error()
            return store.session(None, settings.jwt_issuer, refresh=refresh)
        if request.query_params.get("grant_type") != "password":
            return auth_error("Unsupported grant", "validation_failed")
        identity = store.authenticate(data.get("email"), data.get("password"))
        if not identity:
            return auth_error()
        return store.session(identity, settings.jwt_issuer)

    @app.get("/auth/v1/user", include_in_schema=False)
    def user(request: Request):
        identity = app.state.verifier.verify(
            request.headers.get("authorization", "").removeprefix("Bearer ")
        )
        return store.user(str(identity))

    @app.post("/auth/v1/logout", include_in_schema=False)
    def logout(request: Request):
        identity = app.state.verifier.verify(
            request.headers.get("authorization", "").removeprefix("Bearer ")
        )
        store.revoke(identity)
        return Response(status_code=204)

    @app.post("/auth/v1/recover", include_in_schema=False)
    @app.post("/auth/v1/resend", include_in_schema=False)
    def no_email():
        return auth_error(
            "LOCAL DEVELOPMENT: email delivery unavailable; use local reset command",
            "email_provider_disabled",
            422,
        )

    @app.get("/local/status", include_in_schema=False)
    def status():
        db_status = auth_status = "READY"
        try:
            with app.state.engine.connect() as db:
                db.execute(text("SELECT 1 FROM qadam.businesses LIMIT 1"))
        except Exception:
            db_status = "DATABASE_UNAVAILABLE"
        try:
            with store.db() as db:
                db.execute("SELECT count(*) FROM users").fetchone()
        except Exception:
            auth_status = "AUTH_UNAVAILABLE"
        configured = (
            bool(settings.openai_api_key and settings.openai_model)
            if (settings.ai_provider == "openai")
            else bool(settings.ai_api_key and settings.ai_model)
        )
        return JSONResponse(
            dict(
                mode="LOCAL DEVELOPMENT",
                runtime_id=hashlib.sha256(str(home.resolve()).encode()).hexdigest()[:16],
                source=source,
                working_tree_dirty_at_start=dirty,
                initial_source=config.get("source"),
                external_requests_remaining=(
                    app.state.assistant.local_budget.remaining() if cloud_acceptance else 0
                ),
                local_tools={"transcription": True, "advice": cloud_acceptance},
                frontend="READY",
                backend="READY",
                database=db_status,
                auth=auth_status,
                ai=(
                    "GEMINI SYNTHETIC ACCEPTANCE - BOUNDED BUDGET"
                    if cloud_acceptance
                    else "LOCAL RULE EXTRACTION - EXTERNAL PROVIDER DISABLED"
                    if local_rules
                    else "CONFIGURED_NOT_LIVE_VERIFIED"
                    if configured
                    else "NOT CONFIGURED"
                ),
                voice=(
                    "LOCAL WHISPER + GEMINI SYNTHETIC ACCEPTANCE"
                    if cloud_acceptance
                    else "LOCAL WHISPER + RU/KK RULE EXTRACTION"
                    if local_rules
                    else "CONFIGURED_NOT_LIVE_VERIFIED"
                    if configured
                    and (settings.ai_provider == "gemini" or settings.openai_transcription_model)
                    else "NOT CONFIGURED"
                ),
                assistant=(
                    "GEMINI SYNTHETIC ACCEPTANCE - SERVER FACTS"
                    if cloud_acceptance
                    else "LOCAL SERVER FACTS ONLY"
                    if local_rules
                    else "ENABLED"
                    if settings.assistant_enabled and configured
                    else "NOT CONFIGURED"
                ),
            ),
            status_code=200 if db_status == auth_status == "READY" else 503,
        )

    @app.post("/local/shutdown", include_in_schema=False)
    def shutdown(request: Request):
        import hmac

        if not hmac.compare_digest(
            request.headers.get("x-qadam-control", ""), config["control_token"]
        ):
            return JSONResponse({"error": "Not authorized"}, 403)
        app.state.server.should_exit = True
        return {"status": "stopping"}

    @app.get("/local", include_in_schema=False)
    def console():
        return FileResponse(Path(__file__).with_name("local_console.html"))

    @app.get("/local/research-sources/{key}", include_in_schema=False)
    def research_source(key: str):
        from tools.research_library import documents

        doc = documents().get(key)
        if doc is None:
            return Response(status_code=404)
        return Response(doc[0] + "\n\n" + doc[2], media_type="text/plain")

    @app.get("/local/research-dataset.xlsx", include_in_schema=False)
    def research_dataset():
        return FileResponse(
            Path(__file__).with_name("research_data") / "Qadam_UCI_738.xlsx",
            filename="Qadam_UCI_738.xlsx",
        )

    @app.get("/local/banner.js", include_in_schema=False)
    def banner():
        return Response(
            """
const b=document.createElement('aside');
b.style.cssText='padding:8px;background:#fff3cd;color:#172a27;font:14px system-ui';
const a=document.createElement('a');a.href='/local';
a.textContent='LOCAL DEVELOPMENT · Локальный аккаунт / диагностика';b.append(a);
document.body.prepend(b);
fetch('/local/status').then(r=>r.json()).then(s=>{
b.append(document.createTextNode(' · PostgreSQL: '+s.database+' · AI: '+s.ai+' · Voice: '+s.voice));
if(s.voice==='LOCAL WHISPER + RU/KK RULE EXTRACTION'){
const note=document.createElement('p');
note.textContent='Локально: Whisper распознаёт речь, RU/KZ правила заполняют черновик. '+
'Проверьте каждое поле перед сохранением. Помощник отвечает только по фактам PostgreSQL. '+
'Сыртқы AI өшірулі; сақтау тек сіз растағаннан кейін.';
b.append(note);}
if(s.ai.startsWith('GEMINI SYNTHETIC')){
const note=document.createElement('p');
note.textContent='Только синтетическая приёмка Gemini: лимит общий для голоса и помощника. '+
'Whisper работает локально; текст отправляется Google только по вашему действию. '+
'После исчерпания лимита внешние вызовы заблокированы. Сохранение — только после подтверждения.';
b.append(note);
if(s.external_requests_remaining===0){
const exhausted=document.createElement('p');
exhausted.textContent='Лимит AI исчерпан / AI лимиті аяқталды. '+
'Новые внешние запросы отключены. Ручной ввод доступен.';b.append(exhausted);}}
}).catch(()=>b.append(document.createTextNode(' · Backend unavailable')));
""",
            media_type="text/javascript",
        )

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        # Serve only the locally built React bundle; no source, secrets or traversal.
        if path.startswith(("api/", "auth/", "local/")):
            return JSONResponse({"error": "Not found"}, 404)
        dist = (ROOT / "apps/web/dist-local").resolve()
        target = (dist / path).resolve()
        if not target.is_relative_to(dist):
            return Response(status_code=404)
        if target.is_file() and target.name != "index.html":
            return FileResponse(target)
        index = dist / "index.html"
        if not index.exists():
            return HTMLResponse("Frontend build missing; run START_QADAM.cmd", 503)
        html = index.read_text(encoding="utf-8")
        # Diagnostics stay available at /local without covering the seller UI.
        return HTMLResponse(html)

    return app
