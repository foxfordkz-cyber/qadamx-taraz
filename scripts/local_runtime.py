"""Owned Windows local runtime. No fixtures, cloud calls, reseeds or shared DBs.

Persistent data lives outside Git. API+React use one loopback origin; PostgreSQL
has its own password-protected cluster. Stop uses authenticated graceful API and
pg_ctl with the exact owned data directory, never taskkill or guessed process IDs.
"""

import argparse
import getpass
import hashlib
import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = ROOT / "apps/api"
WEB = ROOT / "apps/web"
HOME = Path(os.environ.get("LOCALAPPDATA", str(ROOT / "tmp"))) / "QadamX-local"
if os.environ.get("QADAM_ACCEPTANCE_HOME"):
    candidate = Path(os.environ["QADAM_ACCEPTANCE_HOME"]).resolve()
    if not candidate.is_relative_to((ROOT / "tmp").resolve()):
        raise RuntimeError("Acceptance data must be in this checkout's ignored tmp directory")
    HOME = candidate
ORIGIN = "http://127.0.0.1:4318"
PG_PORT = 55445
PG = ROOT.parent / "qadam-research-tools/pgsql/bin"
PYTHON = API / ".venv/Scripts/python.exe"


def run(args, **kwargs):
    return subprocess.run([str(a) for a in args], check=True, **kwargs)


def config():
    value = json.loads((HOME / "runtime.json").read_text())
    expected = "postgresql+psycopg://qadam_local_admin:"
    if value.get("mode") != "QADAM_LOCAL_DEVELOPMENT" or not (
        value["database_url"].startswith(expected)
        and value["database_url"].endswith(f"@127.0.0.1:{PG_PORT}/qadam_local")
    ):
        raise RuntimeError("Refusing unknown/shared runtime configuration")
    return value


def protect_home():
    HOME.mkdir(parents=True, exist_ok=True)
    if os.name == "nt":
        account = subprocess.check_output(["whoami"], text=True).strip()
        run(
            [
                "icacls",
                HOME,
                "/inheritance:r",
                "/grant:r",
                f"{account}:(OI)(CI)F",
                "*S-1-5-18:(OI)(CI)F",
            ],
            stdout=subprocess.DEVNULL,
        )


def initialize():
    protect_home()
    if not PG.joinpath("pg_ctl.exe").exists():
        raise RuntimeError(f"PostgreSQL binaries not found: {PG}")
    if not PYTHON.exists() or not shutil.which("node"):
        raise RuntimeError("Python .venv and Node are required; see QADAM_LOCAL_START_GUIDE.md")
    (HOME / "logs").mkdir(exist_ok=True)
    (HOME / "backups").mkdir(exist_ok=True)
    path = HOME / "runtime.json"
    if not path.exists():
        password = secrets.token_urlsafe(36)
        source = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
        with path.open("x") as file:
            json.dump(
                dict(
                    mode="QADAM_LOCAL_DEVELOPMENT",
                    source=source,
                    control_token=secrets.token_urlsafe(48),
                    pg_password=password,
                    database_url=f"postgresql+psycopg://qadam_local_admin:{password}"
                    f"@127.0.0.1:{PG_PORT}/qadam_local",
                ),
                file,
            )
    cfg = config()
    if not (HOME / "ai.env").exists():
        shutil.copyfile(ROOT / "scripts/local-ai.env.example", HOME / "ai.env")
    if not (HOME / "pgdata/PG_VERSION").exists():
        if (HOME / "pgdata").exists() and any((HOME / "pgdata").iterdir()):
            raise RuntimeError("Incomplete existing cluster: preserve it and inspect, no reset")
        password_file = HOME / "init-password.local"
        password_file.write_text(cfg["pg_password"], encoding="utf-8")
        try:
            run(
                [
                    PG / "initdb.exe",
                    "-D",
                    HOME / "pgdata",
                    "-U",
                    "qadam_local_admin",
                    "--auth=scram-sha-256",
                    "--encoding=UTF8",
                    "--locale=C",
                    f"--pwfile={password_file}",
                ]
            )
        finally:
            password_file.unlink(missing_ok=True)
        with (HOME / "pgdata/postgresql.conf").open("a") as file:
            file.write(
                f"\nlisten_addresses='127.0.0.1'\nport={PG_PORT}\n"
                "max_connections=30\nshared_buffers=64MB\n"
            )
    return cfg


def pg_running():
    return (
        subprocess.run(
            [str(PG / "pg_ctl.exe"), "-D", str(HOME / "pgdata"), "status"],
            capture_output=True,
        ).returncode
        == 0
    )


def port_busy(port):
    with socket.socket() as sock:
        return sock.connect_ex(("127.0.0.1", port)) == 0


def pg_environment(cfg):
    return {
        **os.environ,
        "PGPASSWORD": cfg["pg_password"],
        "PGHOST": "127.0.0.1",
        "PGPORT": str(PG_PORT),
        "PGUSER": "qadam_local_admin",
    }


def prepare_database(cfg):
    if not pg_running():
        if port_busy(PG_PORT):
            raise RuntimeError(f"Port {PG_PORT} belongs to another process; nothing stopped")
        run(
            [
                PG / "pg_ctl.exe",
                "-D",
                HOME / "pgdata",
                "-l",
                HOME / "logs/postgres.log",
                "-w",
                "start",
            ],
            creationflags=(subprocess.CREATE_NO_WINDOW | subprocess.CREATE_BREAKAWAY_FROM_JOB)
            if os.name == "nt"
            else 0,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    env = pg_environment(cfg)
    exists = subprocess.check_output(
        [
            str(PG / "psql.exe"),
            "-d",
            "postgres",
            "-Atc",
            "SELECT 1 FROM pg_database WHERE datname='qadam_local'",
        ],
        env=env,
        text=True,
    ).strip()
    if exists != "1":
        run([PG / "createdb.exe", "qadam_local"], env=env)
    # Every start backs up before any additive migration. No drop/reset/seed.
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    run(
        [
            PG / "pg_dump.exe",
            "-Fc",
            "-d",
            "qadam_local",
            "-f",
            HOME / f"backups/qadam-{stamp}.dump",
        ],
        env=env,
    )
    if (HOME / "identities.sqlite3").exists():
        import sqlite3

        with sqlite3.connect(HOME / "identities.sqlite3") as source:
            with sqlite3.connect(HOME / f"backups/auth-{stamp}.sqlite3") as target:
                source.backup(target)
        shutil.copyfile(HOME / "issuer-key.pem", HOME / f"backups/issuer-{stamp}.pem")
    run(
        [PYTHON, "-m", "alembic", "upgrade", "head"],
        cwd=API,
        env={**os.environ, "DATABASE_URL": cfg["database_url"]},
    )


def build_frontend():
    if not (WEB / "node_modules/vite/bin/vite.js").exists():
        run([shutil.which("npm.cmd") or "npm", "ci"], cwd=WEB)
    inputs = [
        *WEB.joinpath("src").rglob("*"),
        WEB / "package-lock.json",
        WEB / "vite.config.ts",
        WEB / "index.html",
    ]
    digest = hashlib.sha256()
    digest.update((ORIGIN + "|local-frontend-v2|assistant|customer-ids|local-ai").encode())
    for path in sorted(inputs):
        if path.is_file():
            digest.update(path.relative_to(ROOT).as_posix().encode())
            digest.update(path.read_bytes())
    stamp = HOME / "frontend.sha256"
    if (
        stamp.exists()
        and stamp.read_text() == digest.hexdigest()
        and (WEB / "dist-local/index.html").exists()
    ):
        print("React build: up to date")
        return
    env = {key: val for key, val in os.environ.items() if not key.startswith("VITE_")}
    env.update(
        VITE_API_BASE_URL=ORIGIN + "/api/v1",
        VITE_SUPABASE_URL=ORIGIN,
        VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_local_development",
        VITE_ASSISTANT_ENABLED="true",
        VITE_CUSTOMER_IDS_ENABLED="true",
        VITE_LOCAL_AI="true",
    )
    run(["node", "node_modules/typescript/bin/tsc", "-b"], cwd=WEB, env=env)
    run(
        ["node", "node_modules/vite/bin/vite.js", "build", "--outDir", "dist-local"],
        cwd=WEB,
        env=env,
    )
    stamp.write_text(digest.hexdigest())


def status():
    try:
        with urllib.request.urlopen(ORIGIN + "/local/status", timeout=4) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 503:
            return json.load(error)
        return None
    except (OSError, ValueError):
        return None


def check():
    result = status()
    print("URL:", ORIGIN + "/local")
    print("Persistent data:", HOME)
    print("PostgreSQL:", "RUNNING (owned cluster)" if pg_running() else "STOPPED")
    print(
        json.dumps(result, ensure_ascii=False, indent=2)
        if result
        else "BACKEND UNAVAILABLE. Run START_QADAM.cmd; inspect logs/server.log."
    )
    return bool(result and result.get("database") == result.get("auth") == "READY")


def start_local_qwen():
    """Use an already installed local model, including after a Windows restart."""
    if port_busy(11434):
        return
    models = Path(os.environ.get("OLLAMA_MODELS") or Path.home() / ".ollama/models")
    manifests = models / "manifests/registry.ollama.ai/library/qwen3"
    executable = shutil.which("ollama")
    if not executable or not any((manifests / tag).is_file() for tag in ("1.7b", "0.6b")):
        return
    try:
        subprocess.Popen(
            [executable, "serve"],
            env={**os.environ, "OLLAMA_HOST": "127.0.0.1:11434", "OLLAMA_NO_CLOUD": "1"},
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            start_new_session=os.name != "nt",
        )
    except OSError:
        print("Local Qwen could not start. Document excerpts remain available.")


def start(open_browser=True):
    cfg = initialize()
    current = status()
    if current and current.get("mode") == "LOCAL DEVELOPMENT":
        expected_id = hashlib.sha256(str(HOME.resolve()).encode()).hexdigest()[:16]
        if current.get("runtime_id") not in (None, expected_id):
            raise RuntimeError("Another Qadam data directory is running; nothing changed")
        if not check():
            raise RuntimeError("Existing local server is unhealthy; inspect CHECK before restart")
    else:
        if port_busy(4318):
            raise RuntimeError("Port 4318 is occupied by another app; nothing stopped")
        prepare_database(cfg)
        build_frontend()
        log = open(HOME / "logs/server.log", "ab", buffering=0)
        env = os.environ.copy()
        # Do not inherit cloud/provider/DB values from an unrelated developer shell.
        sys.path.insert(0, str(API))
        from app.config import Settings

        for key in Settings.model_fields:
            env.pop(key.upper(), None)
        env["QADAM_LOCAL"] = "1"
        flags = (
            (
                subprocess.CREATE_NO_WINDOW
                | subprocess.CREATE_NEW_PROCESS_GROUP
                | subprocess.CREATE_BREAKAWAY_FROM_JOB
            )
            if os.name == "nt"
            else 0
        )
        try:
            process = subprocess.Popen(
                [str(PYTHON), "-u", str(Path(__file__).resolve()), "serve"],
                cwd=API,
                env=env,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=log,
                creationflags=flags,
                start_new_session=os.name != "nt",
            )
        finally:
            log.close()
        (HOME / "server-pid.local").write_text(
            str(process.pid)
        )  # Informational, never kill by PID.
        for _ in range(90):
            if status():
                break
            if process.poll() is not None:
                raise RuntimeError(f"Backend exited ({process.returncode}); see logs/server.log")
            time.sleep(1)
        if not check():
            raise RuntimeError("Readiness failed; data preserved, inspect logs")
    start_local_qwen()
    if open_browser:
        webbrowser.open(ORIGIN + "/local")


def stop():
    cfg = config()
    current = status()
    if current:
        request = urllib.request.Request(
            ORIGIN + "/local/shutdown",
            data=b"",
            headers={"X-Qadam-Control": cfg["control_token"]},
        )
        with urllib.request.urlopen(request, timeout=5) as response:
            if response.status != 200:
                raise RuntimeError("Owned server refused graceful shutdown")
        for _ in range(40):
            if not port_busy(4318):
                break
            time.sleep(0.5)
        if port_busy(4318):
            raise RuntimeError(
                "Server still stopping; PostgreSQL left running to preserve requests"
            )
    elif port_busy(4318):
        raise RuntimeError("Unrecognized listener; nothing stopped")
    if pg_running():
        run([PG / "pg_ctl.exe", "-D", HOME / "pgdata", "-m", "fast", "-w", "stop"])
    print("Only the owned QadamX runtime stopped. All data retained:", HOME)


def serve():
    if os.environ.get("QADAM_LOCAL") != "1":
        raise RuntimeError("Use start, not serve directly")
    sys.path.insert(0, str(API))
    import uvicorn

    from tools.local_app import local_app

    app = local_app(HOME)
    server = uvicorn.Server(
        uvicorn.Config(app, host="127.0.0.1", port=4318, access_log=False, proxy_headers=False)
    )
    app.state.server = server
    server.run()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["start", "stop", "check", "serve", "reset-password"])
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if args.action == "start":
        start(not args.no_browser)
    elif args.action == "stop":
        stop()
    elif args.action == "serve":
        serve()
    elif args.action == "check":
        sys.exit(0 if check() else 1)
    else:
        config()  # Never target another auth store.
        sys.path.insert(0, str(API))
        from tools.local_auth import IdentityStore

        email = input("Local account email: ").strip()
        password = getpass.getpass("New password (12+ characters): ")
        if password != getpass.getpass("Repeat password: "):
            raise ValueError("Passwords do not match; nothing changed")
        IdentityStore(HOME).reset_password(email, password)
        print("Local password changed; old sessions revoked. Businesses and ledger unchanged.")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError, OSError, subprocess.CalledProcessError) as error:
        print(f"QadamX: {type(error).__name__}. {error}", file=sys.stderr)
        sys.exit(1)
