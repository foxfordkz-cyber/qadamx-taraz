"""One-shot, offline CPU ASR worker in its separate pinned virtual environment.

Audio comes through stdin, never a public URL or retained user recording. Loading
one model per request releases its memory before the local text model runs.
"""

import io
import json
import os
import sys
import time
import wave
from pathlib import Path


def main():
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    # Use a direct base interpreter for cancellable Windows workers (no venv
    # redirector child). Dependencies remain isolated in the ASR environment.
    home = Path(os.environ["LOCALAPPDATA"]) / "QadamX-local"
    sys.path.insert(0, str(home / "asr-venv/Lib/site-packages"))
    import numpy as np
    from faster_whisper import WhisperModel

    started = time.monotonic()
    raw = sys.stdin.buffer.read(2_000_001)
    if not raw or len(raw) > 2_000_000:
        raise ValueError("Invalid local audio size")
    with wave.open(io.BytesIO(raw)) as audio:
        if not 0 < audio.getnframes() / audio.getframerate() <= 30:
            raise ValueError("Local audio must be at most 30 seconds")
        if (audio.getframerate(), audio.getnchannels(), audio.getsampwidth()) != (16000, 1, 2):
            raise ValueError("Use the API-normalized 16kHz mono PCM16 WAV")
        samples = np.frombuffer(audio.readframes(audio.getnframes()), dtype="<i2").astype(
            np.float32
        )
        samples /= 32768.0
    if float(np.max(np.abs(samples))) < 0.0001:
        raise ValueError("Silent recording; no speech to transcribe")
    locale = sys.argv[1] if len(sys.argv) > 1 else "auto"
    if locale not in {"auto", "ru", "kk", "en"}:
        raise ValueError("Unsupported local ASR locale")
    model_path = home / "models/whisper-base"
    model = WhisperModel(
        str(model_path),
        device="cpu",
        compute_type="int8",
        cpu_threads=4,
        num_workers=1,
        local_files_only=True,
    )
    segments, info = model.transcribe(
        samples,
        language=None if locale == "auto" else locale,
        beam_size=1,
        best_of=1,
        condition_on_previous_text=False,
        temperature=0,
        vad_filter=False,
    )
    text = " ".join(segment.text.strip() for segment in segments).strip()
    if not text or len(text) > 4000:
        raise ValueError("No usable local transcription")
    print(
        json.dumps(
            {
                "text": text,
                "language": info.language,
                "seconds": round(time.monotonic() - started, 3),
            },
            ensure_ascii=True,
        )
    )


if __name__ == "__main__":
    main()
