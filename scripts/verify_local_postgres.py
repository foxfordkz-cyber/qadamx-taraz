"""Run existing backend tests against a fresh, isolated local *_test database."""

import json
import os
import subprocess
import sys
import time
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parents[1]


def main():
    home = Path(os.environ["LOCALAPPDATA"]) / "QadamX-local"
    if os.environ.get("QADAM_ACCEPTANCE_HOME"):
        home = Path(os.environ["QADAM_ACCEPTANCE_HOME"]).resolve()
        if not home.is_relative_to((ROOT / "tmp").resolve()):
            raise RuntimeError(
                "Acceptance configuration must stay in the checkout's tmp"
            )
    cfg = json.loads((home / "runtime.json").read_text())
    if cfg.get("mode") != "QADAM_LOCAL_DEVELOPMENT":
        raise RuntimeError("Refusing non-local configuration")
    url = make_url(cfg["database_url"])
    if (url.host, url.port, url.database) != ("127.0.0.1", 55445, "qadam_local"):
        raise RuntimeError("Refusing unknown/shared cluster")
    stamp = str(time.time_ns())
    name = "qadam_final_" + stamp + "_test"
    admin = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as db:
        db.execute(text("CREATE DATABASE " + name))
    admin.dispose()
    print("New isolated empty test database:", name, flush=True)
    env = {
        **os.environ,
        "TEST_DATABASE_URL": url.set(database=name).render_as_string(
            hide_password=False
        ),
        # Fixture compares names with this sentinel; it never connects to it.
        "DATABASE_URL": "postgresql+psycopg://unused:unused@127.0.0.1:1/never_connect",
    }
    return subprocess.run(
        [
            sys.executable,
            "-m",
            "pytest",
            *(sys.argv[1:] or ["tests"]),
            "-q",
            "--tb=short",
            "--basetemp",
            str(ROOT / "tmp" / ("local-pg-" + stamp)),
            "--junitxml=" + str(ROOT / "tmp" / ("local-pg-" + stamp + ".xml")),
        ],
        check=False,
        cwd=ROOT / "apps/api",
        env=env,
    ).returncode


if __name__ == "__main__":
    sys.exit(main())
