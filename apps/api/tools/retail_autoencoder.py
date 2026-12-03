"""Reconstruct trailing seven-day UCI sales windows with a 7→3→7 autoencoder."""

import json
import math
import random
from functools import lru_cache
from statistics import mean, pstdev

from tools.coursework_lab import DATA, days


def windows(values):
    return [values[i - 6 : i + 1] for i in range(6, len(values))]


def reconstruct(model, x):
    hidden = [
        math.tanh(b + sum(w * v for w, v in zip(row, x, strict=True)))
        for row, b in zip(model["encoder"], model["encoder_bias"], strict=True)
    ]
    decoded = [
        b + sum(w * h for w, h in zip(row, hidden, strict=True))
        for row, b in zip(model["decoder"], model["decoder_bias"], strict=True)
    ]
    return hidden, decoded


def train(values=None):
    # Run offline via python -m tools.retail_autoencoder. No test/validation inputs.
    if values is None:
        values = [float(r["sales_gbp"]) for r in days() if r["period"] == "train"]
    data = [math.log1p(v) for v in values]
    return fit_encoded(data)


def fit_encoded(data, scale_floor=1e-6):
    center, scale = mean(data), max(scale_floor, pstdev(data))
    samples = windows([(v - center) / scale for v in data])
    rng = random.Random(42)
    model = dict(
        center=center,
        scale=scale,
        encoder_bias=[0.0] * 3,
        decoder_bias=[0.0] * 7,
        encoder=[[rng.uniform(-0.35, 0.35) for _ in range(7)] for _ in range(3)],
        decoder=[[rng.uniform(-0.35, 0.35) for _ in range(3)] for _ in range(7)],
    )
    lr = 0.016
    for _ in range(100):
        rng.shuffle(samples)
        for x in samples:
            h, y = reconstruct(model, x)
            grad = [2 * (v - t) / 7 for v, t in zip(y, x, strict=True)]
            upstream = [
                (1 - v * v) * sum(g * row[j] for g, row in zip(grad, model["decoder"], strict=True))
                for j, v in enumerate(h)
            ]
            for i, g in enumerate(grad):
                model["decoder_bias"][i] -= lr * g
                for j in range(3):
                    model["decoder"][i][j] -= lr * g * h[j]
            for i, g in enumerate(upstream):
                model["encoder_bias"][i] -= lr * g
                for j in range(7):
                    model["encoder"][i][j] -= lr * g * x[j]
    return model


def score(model, values):
    return encoded_score(model, [math.log1p(v) for v in values])


def encoded_score(model, data):
    x = [(v - model["center"]) / model["scale"] for v in data]
    _, y = reconstruct(model, x)
    return math.sqrt(mean((v - w) ** 2 for v, w in zip(x, y, strict=True)))


@lru_cache(maxsize=1)
def anomaly_report():
    model = json.loads((DATA / "autoencoder42.json").read_text())
    validation = [r for r in days() if r["period"] == "validation"]
    test = [r for r in days() if r["period"] == "test"]
    calibration = sorted(
        score(model, w) for w in windows([float(r["sales_gbp"]) for r in validation])
    )
    thresholds = {
        str(p): calibration[math.ceil(p * len(calibration) / 100) - 1] for p in (90, 95, 99)
    }
    sequence = validation[-6:] + test
    results = [
        dict(
            start=w[0]["date"],
            end=w[-1]["date"],
            score=score(model, [float(r["sales_gbp"]) for r in w]),
            total=round(sum(float(r["sales_gbp"]) for r in w), 2),
        )
        for w in windows(sequence)
    ]
    return dict(
        thresholds=thresholds,
        calibration_count=len(calibration),
        windows=sorted(results, key=lambda r: -r["score"]),
    )


if __name__ == "__main__":
    (DATA / "autoencoder42.json").write_text(
        json.dumps(train(), separators=(",", ":")), encoding="utf8"
    )
