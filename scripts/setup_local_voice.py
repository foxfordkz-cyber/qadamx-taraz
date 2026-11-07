"""Explicit one-time download/install. No paid APIs; runtime is offline."""

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOME = Path(os.environ["LOCALAPPDATA"]) / "QadamX-local"


def main():
    if not (HOME / "runtime.json").is_file():
        raise RuntimeError("Run START_QADAM.cmd first")
    python = HOME / "asr-venv/Scripts/python.exe"
    if not python.exists():
        subprocess.run([sys.executable, "-m", "venv", str(HOME / "asr-venv")], check=True)
    subprocess.run(
        [
            str(python),
            "-m",
            "pip",
            "install",
            "--disable-pip-version-check",
            "-r",
            str(ROOT / "scripts/local-asr-requirements.txt"),
        ],
        check=True,
    )
    env = {
        **os.environ,
        "HF_HUB_DISABLE_TELEMETRY": "1",
        "HF_HUB_DISABLE_XET": "1",
        "HF_HOME": str(HOME / "models/hf-cache"),
    }
    env.pop("HF_TOKEN", None)
    env.pop("HUGGING_FACE_HUB_TOKEN", None)
    subprocess.run(
        [
            str(python),
            "-c",
            "from faster_whisper.utils import download_model;import sys;"
            "download_model('base',output_dir=sys.argv[1])",
            str(HOME / "models/whisper-base"),
        ],
        check=True,
        env=env,
    )
    (HOME / "local-ai.json").write_text(json.dumps({"mode": "speech_only"}), encoding="utf-8")
    print("Local Whisper base installed. STOP then START Qadam.")
    print("Voice -> transcript only. Transaction fields remain manual. No paid AI calls.")


if __name__ == "__main__":
    main()
