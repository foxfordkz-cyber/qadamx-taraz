"""Export the two additional seed-42 coursework checkpoints without loading pickle.

Run with the path of the approved Coursework_Submission.zip.
"""

import csv
import io
import json
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

OUTPUT = Path(__file__).resolve().parents[1] / "apps/api/tools/research_data"


def export(archive):
    predictions = list(
        csv.DictReader(
            io.StringIO(archive.read("research/results/predictions.csv").decode())
        )
    )
    for model, sizes in {
        "MLP": [1120, 32, 32, 1],
        "LSTM": [128, 4096, 128, 128, 39, 1],
    }.items():
        prefix = f"{model}_42"
        with ZipFile(
            io.BytesIO(archive.read(f"research/results/models/{prefix}.pt"))
        ) as ck:
            if ck.read(f"{prefix}/byteorder") != b"little":
                raise ValueError("Unexpected checkpoint byte order")
            weights = [
                struct.unpack(f"<{size}f", ck.read(f"{prefix}/data/{i}"))
                for i, size in enumerate(sizes)
            ]
        reference = {
            r["date"]: float(r["prediction_gbp"])
            for r in predictions
            if r["model"] == model and r["seed"] == "42"
        }
        if len(reference) != 30:
            raise ValueError("Missing archive predictions")
        (OUTPUT / f"{model.lower()}42.json").write_text(
            json.dumps(
                {"weights": weights, "reference": reference}, separators=(",", ":")
            ),
            encoding="utf8",
        )


if __name__ == "__main__":
    with ZipFile(sys.argv[1]) as archive:
        export(archive)
