"""Offline comparison of Qadam forecast models on one seller's CSV. Reads a file, prints a report.

Never touches a database or the network. Input columns: date (YYYY-MM-DD), sales_minor (integer
tiyn, empty when not recorded), status (open | closed | not_recorded). One row per day, no gaps.

Chronological rolling origin: for each of the last N weeks the models see only the days before
that week and forecast its 7 days. Scored days: status=open only. Closed days enter the history
as 0; not_recorded days enter the history as the same weekday one week earlier (so models can
run) and are never scored. Run from apps/api:

    python -m tools.real_data.evaluate_csv path/to/sales.csv [--weeks 8] [--json out.json]
"""

import argparse
import csv
import json
import math
import sys
from datetime import date, timedelta
from statistics import fmean

from app.services.forecasting import MIN_TRAIN, ridge_forecast
from tools.range_mlp import MIN_DAYS as MLP_MIN
from tools.range_mlp import forecast_range
from tools.weekly_cnn import MIN_DAYS as CNN_MIN
from tools.weekly_cnn import WINDOW as CNN_WINDOW
from tools.weekly_cnn import WeeklyCNN

STATUSES = {"open", "closed", "not_recorded"}
MODELS = ("seasonal_naive_7", "rolling_mean_7", "mlp_range", "conv1d", "ridge")
MAX_MINOR = 10_000_000_000


class InputError(ValueError):
    pass


def read_rows(path):
    with open(path, newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames or {"date", "sales_minor", "status"} - set(reader.fieldnames):
            raise InputError("Columns must be: date, sales_minor, status")
        rows = []
        for number, raw in enumerate(reader, start=2):
            try:
                day = date.fromisoformat(raw["date"].strip())
            except ValueError:
                raise InputError(f"line {number}: date must be YYYY-MM-DD") from None
            status = raw["status"].strip().lower()
            if status not in STATUSES:
                raise InputError(f"line {number}: status must be open, closed or not_recorded")
            text = (raw["sales_minor"] or "").strip()
            if status == "not_recorded":
                amount = None
            elif status == "closed":
                if text not in ("", "0"):
                    raise InputError(f"line {number}: a closed day must have 0 or empty sales")
                amount = 0
            else:
                if not text.isdigit() or int(text) > MAX_MINOR:
                    raise InputError(f"line {number}: sales_minor must be a whole number of tiyn")
                amount = int(text)
            if rows and day != rows[-1]["date"] + timedelta(days=1):
                raise InputError(f"line {number}: dates must be consecutive (one row per day)")
            rows.append({"date": day, "status": status, "sales_minor": amount})
    if not rows:
        raise InputError("The file has no days")
    return rows


def model_input(rows):
    """Values the models see: closed = 0, not_recorded = same weekday a week earlier (or 0)."""
    values = []
    for i, row in enumerate(rows):
        if row["sales_minor"] is not None:
            values.append(row["sales_minor"])
        else:
            values.append(values[i - 7] if i >= 7 else 0)
    return values


def predict(name, history_rows, values):
    """Seven predictions (and an interval for mlp_range) or None when history is too short."""
    n = len(values)
    if name == "seasonal_naive_7":
        return (values[-7:], None) if n >= 7 else None
    if name == "rolling_mean_7":
        return ([round(fmean(values[-7:]))] * 7, None) if n >= 7 else None
    if name == "mlp_range":
        if n < MLP_MIN:
            return None
        report = forecast_range(
            [
                {"date": str(r["date"]), "sales_minor": v}
                for r, v in zip(history_rows, values, strict=True)
            ],
            "KZT",
        )
        if report["state"] != "ready":
            return None
        week = report["week"]
        return [d["forecast"] for d in week], [(d["low"], d["high"]) for d in week]
    if name == "conv1d":
        if n < CNN_MIN:
            return None
        return WeeklyCNN(values).predict(values[-CNN_WINDOW:]), None
    if name == "ridge":
        if n < MIN_TRAIN:
            return None
        series = [(r["date"], v) for r, v in zip(history_rows, values, strict=True)]
        return ridge_forecast(series, 7, 1.0), None
    raise ValueError(name)


def evaluate(rows, weeks=8):
    values = model_input(rows)
    origins = [len(rows) - 7 * k for k in range(weeks, 0, -1) if len(rows) - 7 * k >= 7]
    scored = {name: {} for name in MODELS}  # day index -> (prediction, interval)
    for origin in origins:
        for name in MODELS:
            out = predict(name, rows[:origin], values[:origin])
            if out is None:
                continue
            predictions, intervals = out
            for k in range(7):
                i = origin + k
                if i < len(rows) and rows[i]["status"] == "open":
                    scored[name][i] = (predictions[k], intervals[k] if intervals else None)
    common = (
        set.intersection(*(set(s) for s in scored.values() if s)) if any(scored.values()) else set()
    )
    table = []
    for name in MODELS:
        days = sorted(scored[name])
        if not days:
            table.append({"model": name, "days": 0})
            continue
        errors = [scored[name][i][0] - rows[i]["sales_minor"] for i in days]
        both = [scored[name][i][0] - rows[i]["sales_minor"] for i in sorted(common)]
        entry = {
            "model": name,
            "days": len(days),
            "mae_minor": round(fmean(abs(e) for e in errors)),
            "rmse_minor": round(math.sqrt(fmean(e * e for e in errors))),
            "common_days": len(both),
            "common_mae_minor": round(fmean(abs(e) for e in both)) if both else None,
        }
        intervals = [(scored[name][i][1], rows[i]["sales_minor"]) for i in days]
        if all(iv is not None for iv, _ in intervals):
            entry["interval_target"] = 0.8
            entry["interval_coverage"] = round(
                sum(lo <= a <= hi for (lo, hi), a in intervals) / len(intervals), 3
            )
        table.append(entry)
    counts = {s: sum(r["status"] == s for r in rows) for s in STATUSES}
    return {
        "period": [str(rows[0]["date"]), str(rows[-1]["date"])],
        "days": len(rows),
        "status_counts": counts,
        "test_weeks": len(origins),
        "scored": "open days of the last test weeks only",
        "models": table,
        "best_on_common_days": min(
            (t for t in table if t.get("common_mae_minor") is not None),
            key=lambda t: t["common_mae_minor"],
            default={"model": None},
        )["model"],
    }


def tenge(minor):
    return "–" if minor is None else f"{minor / 100:,.0f}".replace(",", " ")


def markdown(result):
    counts = result["status_counts"]
    lines = [
        f"Period {result['period'][0]} … {result['period'][1]}, {result['days']} days "
        f"(open {counts['open']}, closed {counts['closed']}, "
        f"not recorded {counts['not_recorded']}); test weeks: {result['test_weeks']}.",
        "",
        "| Model | Scored days | MAE, ₸ | RMSE, ₸ | MAE on common days, ₸ | Interval coverage |",
        "|---|---|---|---|---|---|",
    ]
    for t in result["models"]:
        if not t["days"]:
            lines.append(f"| {t['model']} | 0 (not enough history) | – | – | – | – |")
            continue
        cov = (
            f"{t['interval_coverage'] * 100:.1f} % (target 80 %)"
            if "interval_coverage" in t
            else "–"
        )
        lines.append(
            f"| {t['model']} | {t['days']} | {tenge(t['mae_minor'])} | {tenge(t['rmse_minor'])} "
            f"| {tenge(t['common_mae_minor'])} | {cov} |"
        )
    lines += ["", f"Lowest MAE on common days: {result['best_on_common_days']}."]
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv")
    parser.add_argument("--weeks", type=int, default=8)
    parser.add_argument("--json")
    args = parser.parse_args(argv)
    try:
        result = evaluate(read_rows(args.csv), max(1, min(args.weeks, 52)))
    except InputError as error:
        print(f"Input error: {error}", file=sys.stderr)
        return 2
    print(markdown(result))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as out:
            json.dump(result, out, ensure_ascii=False, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
