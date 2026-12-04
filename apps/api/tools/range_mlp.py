"""Seven-day forecast with an honest range for small shops (28+ days of history).

A tiny MLP (one hidden layer, tanh) is trained on this shop's own days: it sees the previous
seven days and the weekday of the day to predict. The range comes from the model's errors on the
last 14 days that it did not train on (80th percentile of absolute error), not from a formula.
Pure Python, deterministic, integer minor currency units. Nothing is stored or written.
"""

import math
import random
from datetime import date, timedelta
from statistics import mean, pstdev

WINDOW, HORIZON, HOLDOUT = 7, 7, 14
MIN_DAYS = 28
MAX_DAYS = 120
HIDDEN, EPOCHS, RATE = 6, 22, 0.02
INPUTS = WINDOW + 7 + 1


class RangeMLP:
    def __init__(self, amounts, first_weekday):
        self.first_weekday = first_weekday
        self.center = mean(amounts)
        self.scale = max(pstdev(amounts), 1.0)
        rng = random.Random(7)
        self.w1 = [[rng.uniform(-0.25, 0.25) for _ in range(INPUTS)] for _ in range(HIDDEN)]
        self.b1 = [0.0] * HIDDEN
        self.w2 = [rng.uniform(-0.25, 0.25) for _ in range(HIDDEN)]
        self.b2 = 0.0
        series = [(x - self.center) / self.scale for x in amounts]
        samples = []
        for end in range(WINDOW, len(series) - HORIZON + 1):
            for k in range(HORIZON):
                samples.append(
                    (self.vector(series[end - WINDOW : end], end + k, k), series[end + k])
                )
        for _ in range(EPOCHS):
            rng.shuffle(samples)
            for x, y in samples:
                self.step(x, y)

    def vector(self, window, day_index, k):
        weekday = (self.first_weekday + day_index) % 7
        return [*window, *[1.0 if d == weekday else 0.0 for d in range(7)], k / HORIZON]

    def forward(self, x):
        hidden = [
            math.tanh(b + sum(w * v for w, v in zip(row, x, strict=True)))
            for row, b in zip(self.w1, self.b1, strict=True)
        ]
        return hidden, self.b2 + sum(w * h for w, h in zip(self.w2, hidden, strict=True))

    def step(self, x, target):
        hidden, out = self.forward(x)
        grad = max(-1.0, min(1.0, out - target))  # Huber, delta 1
        for j, h in enumerate(hidden):
            back = grad * self.w2[j] * (1 - h * h)
            self.w2[j] -= RATE * grad * h
            row = self.w1[j]
            for i, v in enumerate(x):
                row[i] -= RATE * back * v
            self.b1[j] -= RATE * back
        self.b2 -= RATE * grad

    def predict(self, history, day_index):
        """Seven days after `history` (the last WINDOW values); day_index = index of the first."""
        window = [(v - self.center) / self.scale for v in history[-WINDOW:]]
        return [
            max(
                0,
                round(
                    self.forward(self.vector(window, day_index + k, k))[1] * self.scale
                    + self.center
                ),
            )
            for k in range(HORIZON)
        ]


def quantile(values, q):
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, math.ceil(q * len(ordered)) - 1)]


def forecast_range(history, currency):
    rows = history[-MAX_DAYS:]
    n = len(rows)
    info = {"currency": currency, "available": n, "required": MIN_DAYS}
    if n < MIN_DAYS:
        return {**info, "state": "short"}
    amounts = [r["sales_minor"] for r in rows]
    if sum(v > 0 for v in amounts) < 10 or len(set(amounts)) < 2:
        return {**info, "state": "sparse"}
    first = date.fromisoformat(str(rows[0]["date"])).weekday()
    train = amounts[:-HOLDOUT]
    model = RangeMLP(train, first)
    errors, base_errors = [], []
    for start in range(len(train), n, HORIZON):
        actual = amounts[start : start + HORIZON]
        predicted = model.predict(amounts[:start], start)[: len(actual)]
        errors += [abs(p - a) for p, a in zip(predicted, actual, strict=True)]
        base_errors += [abs(amounts[start - HORIZON + k] - a) for k, a in enumerate(actual)]
    margin = int(quantile(errors, 0.8))
    final = RangeMLP(amounts, first)
    end = date.fromisoformat(str(rows[-1]["date"]))
    week = []
    for k, value in enumerate(final.predict(amounts, n)):
        week.append(
            {
                "date": str(end + timedelta(days=k + 1)),
                "forecast": value,
                "low": max(0, value - margin),
                "high": value + margin,
            }
        )
    return {
        **info,
        "state": "ready",
        "holdout_days": HOLDOUT,
        "margin": margin,
        "coverage": 0.8,
        "mae": {"mlp": round(mean(errors)), "last_week": round(mean(base_errors))},
        "better_than_last_week": mean(errors) < mean(base_errors),
        "week": week,
    }
