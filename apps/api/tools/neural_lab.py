"""Local CPU inference for the approved coursework. No store or cloud data."""

import json
import math
from datetime import date
from functools import lru_cache
from statistics import mean

from tools.coursework_lab import DATA, days

MODELS = ("MLP", "LSTM", "GRU")


@lru_cache(maxsize=3)
def checkpoint(model):
    if model not in MODELS:
        raise ValueError("Unknown architecture")
    return json.loads((DATA / f"{model.lower()}42.json").read_text())


def sigmoid(x):
    return 1 / (1 + math.exp(-x)) if x >= 0 else math.exp(x) / (1 + math.exp(x))


def linear(weights, inputs, biases):
    width = len(inputs)
    return [
        b + sum(w * x for w, x in zip(weights[j * width : (j + 1) * width], inputs, strict=True))
        for j, b in enumerate(biases)
    ]


def predict(model, window, weekday):
    scaler = checkpoint("GRU")
    x = [(v - scaler["mean"]) / scaler["std"] for v in window]
    weights = checkpoint(model)["weights"]
    if model == "MLP":
        wi, bi, head, bias = weights
        features = x + [float(i == weekday) for i in range(7)]
        hidden = [max(0.0, z) for z in linear(wi, features, bi)]
        value = sum(a * b for a, b in zip(head[:32], hidden, strict=True))
    else:
        wi, wh, bi, bh, head, bias = weights
        hidden = [0.0] * 32
        cell = [0.0] * 32
        for v in x:
            recurrent = linear(wh, hidden, bh)
            gates = [w * v + b + r for w, b, r in zip(wi, bi, recurrent, strict=True)]
            if model == "LSTM":
                cell = [
                    sigmoid(gates[j + 32]) * c + sigmoid(gates[j]) * math.tanh(gates[j + 64])
                    for j, c in enumerate(cell)
                ]
                hidden = [sigmoid(gates[j + 96]) * math.tanh(c) for j, c in enumerate(cell)]
            else:
                updated = []
                for j in range(32):
                    z = sigmoid(gates[j + 32])
                    candidate = math.tanh(
                        wi[j + 64] * v + bi[j + 64] + sigmoid(gates[j]) * recurrent[j + 64]
                    )
                    updated.append((1 - z) * candidate + z * hidden[j])
                hidden = updated
        value = sum(a * b for a, b in zip(head[:32], hidden, strict=True)) + head[32 + weekday]
    return max(0.0, (value + bias[0]) * scaler["std"] + scaler["mean"])


def roll(model, history, dates):
    window = history[-28:].copy()
    result = []
    for day in dates:
        value = predict(model, window, date.fromisoformat(day).weekday())
        window = window[1:] + [value]
        result.append(round(value, 2))
    return result


def experiment_data(horizon):
    if horizon not in (7, 30):
        raise ValueError("Choose 7 or 30 days")
    history = [r for r in days() if r["period"] in ("train", "validation")]
    test = [r for r in days() if r["period"] == "test"][:horizon]
    return history, test


def scores(predicted, actual):
    errors = [p - a for p, a in zip(predicted, actual, strict=True)]
    return dict(
        mae=round(mean(abs(e) for e in errors), 2),
        rmse=round(math.sqrt(mean(e * e for e in errors)), 2),
    )


@lru_cache(maxsize=2)
def backtest(horizon):
    history, test = experiment_data(horizon)
    past = [float(r["sales_gbp"]) for r in history]
    dates = [r["date"] for r in test]
    actual = [float(r["sales_gbp"]) for r in test]
    forecasts = {model: roll(model, past, dates) for model in MODELS}
    forecasts["Seasonal Naive"] = [past[-7 + i % 7] for i in range(horizon)]
    return dict(
        dates=dates,
        actual=actual,
        forecasts=forecasts,
        metrics={m: scores(p, actual) for m, p in forecasts.items()},
    )


@lru_cache(maxsize=128)
def scenario(model, horizon, span, percent):
    if model not in MODELS or span not in (1, 7, 14) or percent not in (-50, -25, 0, 25, 50):
        raise ValueError("Invalid experiment settings")
    history, test = experiment_data(horizon)
    past = [float(r["sales_gbp"]) for r in history]
    changed = past[:-span] + [v * (1 + percent / 100) for v in past[-span:]]
    return dict(
        start=history[-span]["date"],
        end=history[-1]["date"],
        forecast=roll(model, changed, [r["date"] for r in test]),
    )


@lru_cache(maxsize=3)
def occlusion(model):
    history, test = experiment_data(7)
    window = [float(r["sales_gbp"]) for r in history[-28:]]
    earlier = history[:-28]
    typical = [
        mean(float(r["sales_gbp"]) for r in earlier if date.fromisoformat(r["date"]).weekday() == d)
        for d in range(7)
    ]
    target = date.fromisoformat(test[0]["date"]).weekday()
    original = predict(model, window, target)
    effects = []
    for start in range(0, 28, 7):
        changed = window.copy()
        block = history[-28:][start : start + 7]
        for j, row in enumerate(block, start):
            changed[j] = typical[date.fromisoformat(row["date"]).weekday()]
        value = predict(model, changed, target)
        effects.append(
            dict(
                start=block[0]["date"],
                end=block[-1]["date"],
                forecast=round(value, 2),
                delta=round(value - original, 2),
            )
        )
    return dict(
        date=test[0]["date"],
        baseline=round(original, 2),
        effects=sorted(effects, key=lambda e: abs(e["delta"]), reverse=True),
    )
