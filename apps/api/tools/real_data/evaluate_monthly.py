"""One-month-ahead forecast check on the REAL monthly retail turnover of Zhambyl region.

Data: docs/real-data/kz/zhambyl_retail_monthly.csv
(Bureau of National Statistics of Kazakhstan, see SOURCES.json).
Chronological rolling origin: each scored month is forecast only from the months before it.
This is regional retail, not one shop: it shows whether simple seasonal models catch the real
calendar (January drop, March and June peaks, December peak), not the accuracy for a single seller.

    uv run python -m tools.real_data.evaluate_monthly \
        ../../docs/real-data/kz/zhambyl_retail_monthly.csv
"""

import argparse
import csv
import json
import sys
from pathlib import Path
from statistics import fmean

MODELS = ("naive_last_month", "seasonal_naive_12", "seasonal_with_trend")


def read_series(path):
    with open(path, newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    months = [row["month"] for row in rows]
    values = [int(row["retail_thousand_kzt"]) for row in rows]
    if months != sorted(months) or len(set(months)) != len(months):
        raise ValueError("months must be unique and increasing")
    for previous, current in zip(months, months[1:], strict=False):
        y, m = map(int, previous.split("-"))
        expected = f"{y + (m == 12)}-{1 if m == 12 else m + 1:02d}"
        if current != expected:
            raise ValueError(f"gap after {previous}")
    if any(v <= 0 for v in values):
        raise ValueError("turnover must be positive")
    return months, values


def predict(name, history):
    if name == "naive_last_month":
        return history[-1]
    if name == "seasonal_naive_12":
        return history[-12]
    # Same month last year times the growth of the last 12 months over the 12 before them.
    growth = sum(history[-12:]) / sum(history[-24:-12])
    return round(history[-12] * growth)


def evaluate(months, values, last=24):
    if len(values) < last + 24:
        raise ValueError("need at least 24 months of history before the scored months")
    start = len(values) - last
    rows = []
    for t in range(start, len(values)):
        history = values[:t]
        rows.append(
            {
                "month": months[t],
                "actual": values[t],
                **{name: predict(name, history) for name in MODELS},
            }
        )
    summary = {}
    for name in MODELS:
        errors = [(r[name] - r["actual"]) / r["actual"] for r in rows]
        summary[name] = {
            "mape_pct": round(100 * fmean(abs(e) for e in errors), 1),
            "bias_pct": round(100 * fmean(errors), 1),
            "worst_pct": round(100 * max(abs(e) for e in errors), 1),
        }
    scored = [rows[0]["month"], rows[-1]["month"]]
    return {"scored_months": scored, "summary": summary, "rows": rows}


def seasonality(months, values, years=3):
    """Average share of each calendar month in its year, over the last full years."""
    counts = {}
    for m in months:
        counts[m[:4]] = counts.get(m[:4], 0) + 1
    full = sorted(year for year, n in counts.items() if n == 12)[-years:]
    shares = {f"{k:02d}": [] for k in range(1, 13)}
    for year in full:
        total = sum(v for m, v in zip(months, values, strict=True) if m[:4] == year)
        for m, v in zip(months, values, strict=True):
            if m[:4] == year:
                shares[m[5:]].append(v / total)
    return {"years": full, "share_pct": {k: round(100 * fmean(v), 2) for k, v in shares.items()}}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv")
    parser.add_argument("--last", type=int, default=24)
    parser.add_argument("--json")
    parser.add_argument("--web", help="write the compact file the web page imports")
    args = parser.parse_args(argv)
    months, values = read_series(args.csv)
    result = evaluate(months, values, args.last)
    result["seasonality"] = seasonality(months, values)
    result["series_range"] = [months[0], months[-1]]
    if args.json:
        with open(args.json, "w", encoding="utf-8") as handle:
            json.dump(result, handle, ensure_ascii=False, indent=2)
    if args.web:
        with open(Path(args.csv).with_name("SOURCES.json"), encoding="utf-8") as handle:
            sources = json.load(handle)
        retail = next(s for s in sources if s["file"] == "zhambyl_retail_monthly.csv")
        web = {
            "source": {k: retail[k] for k in ("title", "publisher", "page", "retrieved_at")},
            "unit": "thousand_kzt",
            "series": [[m, v] for m, v in zip(months, values, strict=True)],
            "summary": result["summary"],
            "scored_months": result["scored_months"],
            "seasonality": result["seasonality"],
        }
        with open(args.web, "w", encoding="utf-8") as handle:
            json.dump(web, handle, ensure_ascii=False, separators=(",", ":"))
            handle.write(chr(10))
    keys = ("series_range", "scored_months", "summary", "seasonality")
    print(json.dumps({k: result[k] for k in keys}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
