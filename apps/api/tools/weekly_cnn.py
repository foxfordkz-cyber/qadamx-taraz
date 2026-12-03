"""Local direct seven-day retail forecast. All amounts are integer minor currency units."""

import math
import random
from datetime import date, timedelta
from decimal import Decimal
from functools import lru_cache
from statistics import mean, pstdev

from tools.coursework_lab import days

WINDOW, HORIZON, VALIDATION = 14, 7, 28
MIN_DAYS = 112


class WeeklyCNN:
    """Four trainable width-3 temporal filters (stride 2) and a seven-output head."""

    def __init__(self, amounts):
        self.center = mean(amounts)
        self.scale = max(pstdev(amounts), 1.0)
        rng = random.Random(42)
        self.kernels = [[rng.uniform(-0.3, 0.3) for _ in range(3)] for _ in range(4)]
        self.bias = [0.0] * 4
        self.head = [[rng.uniform(-0.03, 0.03) for _ in range(24)] for _ in range(7)]
        self.offset = [0.0] * 7
        series = self.normalize(amounts)
        origins = list(range(WINDOW, len(series) - HORIZON + 1, 2))
        for _ in range(24):
            rng.shuffle(origins)
            for end in origins:
                self.step(series[end - WINDOW : end], series[end : end + HORIZON])

    def normalize(self, amounts):
        return [(x - self.center) / self.scale for x in amounts]

    def forward(self, x):
        features = []
        for kernel, bias in zip(self.kernels, self.bias, strict=True):
            for i in range(0, WINDOW - 2, 2):
                features.append(
                    math.tanh(bias + kernel[0] * x[i] + kernel[1] * x[i + 1] + kernel[2] * x[i + 2])
                )
        # Learn a correction to the same weekday of the previous week.
        outputs = [
            x[-7 + k] + self.offset[k] + sum(w * h for w, h in zip(row, features, strict=True))
            for k, row in enumerate(self.head)
        ]
        return features, outputs

    def step(self, x, target):
        features, pred = self.forward(x)
        upstream = [0.0] * len(features)
        rate = 0.012
        for k, (y, truth) in enumerate(zip(pred, target, strict=True)):
            # Gradient of the mean Huber loss (delta 1, in normalized units).
            grad = max(-1.0, min(1.0, y - truth)) / HORIZON
            row = self.head[k]
            for j, value in enumerate(features):
                upstream[j] += row[j] * grad
                row[j] -= rate * grad * value
            self.offset[k] -= rate * grad
        for j, activation in enumerate(features):
            f, pos = divmod(j, 6)
            grad = upstream[j] * (1 - activation * activation)
            for t in range(3):
                self.kernels[f][t] -= rate * grad * x[pos * 2 + t]
            self.bias[f] -= rate * grad

    def predict(self, window):
        _, pred = self.forward(self.normalize(window))
        return [max(0, round(v * self.scale + self.center)) for v in pred]


def metrics(pairs):
    errors = [p - a for p, a in pairs]
    return {
        "mae": round(mean(abs(e) for e in errors), 3),
        "rmse": round(math.sqrt(mean(e * e for e in errors)), 3),
    }


def evaluate_week(history, currency):
    rows = history[-365:]
    n = len(rows)
    info = {"currency": currency, "available": n, "required": MIN_DAYS}
    if n < MIN_DAYS:
        return {**info, "state": "short"}
    amounts = [r["sales_minor"] for r in rows]
    train = amounts[:-VALIDATION]
    if sum(v > 0 for v in train) < 14 or len(set(train)) < 2:
        return {**info, "state": "sparse"}
    model = WeeklyCNN(train)
    errors = {"cnn": [], "weekly": []}
    for i in range(len(train), n, HORIZON):
        actual = amounts[i : i + HORIZON]
        errors["cnn"].extend(zip(model.predict(amounts[i - WINDOW : i]), actual, strict=True))
        errors["weekly"].extend(zip(amounts[i - HORIZON : i], actual, strict=True))
    summary = {name: metrics(pairs) for name, pairs in errors.items()}
    # Choose using unrounded validation absolute errors; ties go to the reference.
    selected = (
        "cnn"
        if sum(abs(p - a) for p, a in errors["cnn"]) < sum(abs(p - a) for p, a in errors["weekly"])
        else "weekly"
    )
    cnn = WeeklyCNN(amounts).predict(amounts[-WINDOW:])
    end = date.fromisoformat(str(rows[-1]["date"]))
    return {
        **info,
        "state": "ready",
        "selected": selected,
        "metrics": summary,
        "validation_start": str(rows[-VALIDATION]["date"]),
        "validation_end": str(end),
        "fit_days": len(train),
        "week": [
            {"date": str(end + timedelta(days=k + 1)), "cnn": v, "weekly": amounts[k - HORIZON]}
            for k, v in enumerate(cnn)
        ],
    }


@lru_cache(maxsize=1)
def public_replay():
    rows = days()

    def minor(row):
        return int(Decimal(row["sales_gbp"]) * 100)

    history = [
        {"date": r["date"], "sales_minor": minor(r)}
        for r in rows
        if r["period"] in ("train", "validation")
    ]
    report = evaluate_week(history, "GBP")
    test = {r["date"]: minor(r) for r in rows if r["period"] == "test"}
    for row in report["week"]:
        row["actual"] = test[row["date"]]
    report["test_metrics"] = {
        name: metrics([(r[name], r["actual"]) for r in report["week"]])
        for name in ("cnn", "weekly")
    }
    return report


if __name__ == "__main__":
    import json

    print(json.dumps(public_replay(), indent=2))
