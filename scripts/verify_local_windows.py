"""Opt-in acceptance in a NEW cluster; always restore the user's owned runtime.

Never run while the user is entering data. No cloud keys copied, no paid requests.
The local model directories are shared read-only by convention; identities and
PostgreSQL are separate. Evidence and test data remain in ignored tmp/.
"""

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
USER_HOME = Path(os.environ["LOCALAPPDATA"]) / "QadamX-local"


def main():
    if os.name != "nt" or os.environ.get("QADAM_LOCAL_ACCEPTANCE") != "1":
        raise RuntimeError("Windows and explicit QADAM_LOCAL_ACCEPTANCE=1 required")
    env = os.environ.copy()
    env.pop("QADAM_ACCEPTANCE_HOME", None)
    home = ROOT / "tmp" / ("local-final-acceptance-" + str(int(time.time())))
    home.mkdir(parents=True, exist_ok=False)
    shutil.copyfile(ROOT / "scripts/local-ai.env.example", home / "ai.env")
    for directory in ("models", "asr-venv"):
        source = USER_HOME / directory
        if not source.is_dir():
            raise RuntimeError("Install local voice first; acceptance does not fake recognition")
        subprocess.run(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "New-Item -ItemType Junction -Path '"
                + str(home / directory).replace("'", "''")
                + "' -Target '"
                + str(source).replace("'", "''")
                + "' | Out-Null",
            ],
            check=True,
        )
    (home / "local-ai.json").write_text('{"mode":"speech_only"}')
    # Reuse the same already verified React build, not the user's DB/Auth.
    if (USER_HOME / "frontend.sha256").exists():
        shutil.copyfile(USER_HOME / "frontend.sha256", home / "frontend.sha256")
    qa = {**env, "QADAM_ACCEPTANCE_HOME": str(home)}
    launcher = [sys.executable, str(ROOT / "scripts/local_runtime.py")]
    print("Separate acceptance data:", home, flush=True)
    subprocess.run(launcher + ["stop"], cwd=ROOT, env=env, check=True)
    try:
        subprocess.run(launcher + ["start", "--no-browser"], cwd=ROOT, env=qa, check=True)
        result = subprocess.run(
            [
                "node",
                "node_modules/@playwright/test/cli.js",
                "test",
                "-c",
                "e2e/persistent-local.playwright.config.ts",
                "--reporter=line",
            ],
            cwd=ROOT / "apps/web",
            env=qa,
        )
        (home / "result.json").write_text(json.dumps({"exit_code": result.returncode}))
    finally:
        try:
            subprocess.run(launcher + ["stop"], cwd=ROOT, env=qa, check=True)
        finally:
            subprocess.run(launcher + ["start", "--no-browser"], cwd=ROOT, env=env, check=True)
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
