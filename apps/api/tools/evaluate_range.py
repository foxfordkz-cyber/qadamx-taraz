"""Measure the 7-day range model on SYNTHETIC shops (no real data): coverage and error vs baseline.

Each shop: weekday pattern + noise, seeded. The last 7 days are cut off before the model sees
them and then compared with the forecast. Run: python -m tools.evaluate_range
"""

import random
import sys
from datetime import date, timedelta
from statistics import mean

from tools.range_mlp import forecast_range

BUCKETS = ((35, 42), (49, 63), (77, 91))
SHOPS_PER_BUCKET = 60


def shop(rng, days):
    base = rng.uniform(150_000, 900_000)
    week = [rng.uniform(0.6, 1.5) for _ in range(7)]
    noise = rng.uniform(0.08, 0.35)
    start = date(2026, 1, 5) + timedelta(days=rng.randrange(7))
    rows = []
    for k in range(days):
        day = start + timedelta(days=k)
        value = base * week[day.weekday()] * max(0.1, rng.gauss(1, noise))
        rows.append({"date": str(day), "sales_minor": int(value)})
    return rows


def evaluate():
    out = []
    for low, high in BUCKETS:
        rng = random.Random(low)
        hit = total = 0
        mlp, last_week, better = [], [], 0
        for _ in range(SHOPS_PER_BUCKET):
            rows = shop(rng, rng.randint(low, high) + 7)
            history, truth = rows[:-7], [r["sales_minor"] for r in rows[-7:]]
            report = forecast_range(history, "KZT")
            if report["state"] != "ready":
                continue
            for day, actual in zip(report["week"], truth, strict=True):
                hit += day["low"] <= actual <= day["high"]
                total += 1
                mlp.append(abs(day["forecast"] - actual))
            tail = [r["sales_minor"] for r in history[-7:]]
            last_week += [abs(p - a) for p, a in zip(tail, truth, strict=True)]
            better += mean(
                abs(d["forecast"] - a) for d, a in zip(report["week"], truth, strict=True)
            ) < mean(abs(p - a) for p, a in zip(tail, truth, strict=True))
        out.append((f"{low}-{high}", total // 7, hit / total, mean(mlp), mean(last_week), better))
    return out


if __name__ == "__main__":
    print("history_days shops coverage mae_mlp mae_last_week mlp_better_shops")
    for name, shops, cov, a, b, better in evaluate():
        print(f"{name} {shops} {cov:.3f} {a:.0f} {b:.0f} {better}")
    sys.exit(0)
