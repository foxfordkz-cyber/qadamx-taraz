"""Learn weekly unit-sales quantiles on UCI Online Retail II (D. Chen, CC BY 4.0).
Run: python scripts/train_stock_models.py path/to/online+retail+ii.zip
Build dependencies: numpy and openpyxl. Browser inference uses only exported parameters.
"""

import io
import json
import re
import sys
import zipfile
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import openpyxl

START = date(2009, 12, 7)
VALID = date(2010, 9, 6)
TEST = date(2010, 11, 1)
END = date(2010, 11, 29)  # exclusive, Monday
WINDOW = 8
N_SKUS = 80
TAU = np.array([0.5, 0.9])
OUT = (
    Path(__file__).resolve().parents[1]
    / "apps/web/src/features/seller/research/stock-models.json"
)


def week(day):
    return (day - START).days // 7


def load_rows(archive):
    names, invoices = defaultdict(Counter), defaultdict(set)
    units = defaultdict(lambda: np.zeros(week(END), dtype=int))
    seen = set()
    with zipfile.ZipFile(archive) as z:
        book = openpyxl.load_workbook(
            io.BytesIO(z.read("online_retail_II.xlsx")), read_only=True, data_only=True
        )
        rows = iter(book.worksheets[0].values)
        assert list(next(rows))[:6] == [
            "Invoice",
            "StockCode",
            "Description",
            "Quantity",
            "InvoiceDate",
            "Price",
        ]
        for invoice, sku, name, qty, stamp, price, _, country in rows:
            sku = str(sku).strip().upper()
            if (
                country != "United Kingdom"
                or not str(invoice).isdigit()
                or not stamp
                or not re.fullmatch(r"\d{5}[A-Z]?", sku)
                or not name
                or not qty
                or qty <= 0
                or not price
                or price <= 0
            ):
                continue
            day = stamp.date()
            if not START <= day < END:
                continue
            key = (invoice, sku, qty, stamp, price)
            if key in seen:
                continue
            seen.add(key)
            units[sku][week(day)] += int(qty)
            if day < VALID:
                invoices[sku].add(invoice)
                names[sku][str(name).strip()] += 1
        book.close()
    skus = sorted(invoices, key=lambda s: (-len(invoices[s]), s))[:N_SKUS]
    catalog = [
        {
            "sku": s,
            "name": names[s].most_common(1)[0][0],
            "weeks": units[s][week(TEST) - WINDOW :].tolist(),
        }
        for s in skus
    ]
    return np.stack([units[s] for s in skus]), catalog


def examples(series, begin, end):
    # All features and scaling use only the eight weeks before the target.
    history = np.concatenate([series[:, i - WINDOW : i] for i in range(begin, end)])
    target = np.concatenate([series[:, i] for i in range(begin, end)])
    scale = np.maximum(1, history.mean(axis=1, keepdims=True))
    return history, np.log1p(history / scale), scale, target[:, None]


def adam_step(params, grads, m, v, step):
    for p, g, a, b in zip(params, grads, m, v, strict=True):
        a *= 0.9
        a += 0.1 * g
        b *= 0.999
        b += 0.001 * g * g
        p -= 0.002 * (a / (1 - 0.9**step)) / (np.sqrt(b / (1 - 0.999**step)) + 1e-8)


def radial(x, centers, width):
    d2 = ((x[:, None] - centers) ** 2).sum(axis=2)
    return np.exp(-d2 / (2 * width**2))


def fit(x, y, name):
    rng = np.random.default_rng(42)
    if name == "mlp":
        params = [
            rng.normal(0, 0.3, (WINDOW, 32)),
            np.zeros(32),
            rng.normal(0, 0.18, (32, 16)),
            np.zeros(16),
            rng.normal(0, 0.12, (16, 2)),
            np.array([0.8, 1.5]),
        ]
    else:
        centers = x[rng.choice(len(x), 24, replace=False)].copy()
        for _ in range(20):
            nearest = ((x[:, None] - centers) ** 2).sum(axis=2).argmin(axis=1)
            for i in range(len(centers)):
                cluster = x[nearest == i]
                if len(cluster):
                    centers[i] = cluster.mean(axis=0)
        distances = np.linalg.norm(centers[:, None] - centers, axis=2)
        np.fill_diagonal(distances, np.inf)
        width = max(0.1, np.median(distances.min(axis=1)))
        x = radial(x, centers, width)
        params = [rng.normal(0, 0.06, (24, 2)), np.array([0.8, 1.5])]
    m, v = [[np.zeros_like(p) for p in params] for _ in range(2)]
    step = 0
    for _ in range(45):
        indices = rng.permutation(len(x))
        for begin in range(0, len(x), 96):
            ix = indices[begin : begin + 96]
            batch = x[ix]
            if name == "mlp":
                h1 = np.maximum(0, batch @ params[0] + params[1])
                h2 = np.maximum(0, h1 @ params[2] + params[3])
                features = h2
            else:
                features = batch
            pred = features @ params[-2] + params[-1]
            delta = ((pred > y[ix]).astype(float) - TAU) / (2 * len(ix))
            grads = [features.T @ delta, delta.sum(axis=0)]
            if name == "mlp":
                d2 = (delta @ params[-2].T) * (h2 > 0)
                d1 = (d2 @ params[2].T) * (h1 > 0)
                grads = [
                    batch.T @ d1,
                    d1.sum(axis=0),
                    h1.T @ d2,
                    d2.sum(axis=0),
                    *grads,
                ]
            step += 1
            adam_step(params, grads, m, v, step)
    exported = {"weights": [p.round(8).tolist() for p in params]}
    if name == "rbf":
        exported.update(centers=centers.round(8).tolist(), width=round(float(width), 8))
    return exported


def predict(model, name, history, x, scale):
    if name == "baseline":
        return np.quantile(history, TAU, axis=1).T
    p = list(map(np.asarray, model["weights"]))
    if name == "mlp":
        features = np.maximum(0, np.maximum(0, x @ p[0] + p[1]) @ p[2] + p[3])
    else:
        features = radial(x, np.asarray(model["centers"]), model["width"])
    return np.maximum(0, np.sort(features @ p[-2] + p[-1], axis=1)) * scale


def evaluate(models, series, begin, end):
    hist, x, scale, target = examples(series, begin, end)
    report = {}
    for name in ("mlp", "rbf", "baseline"):
        pred = predict(models.get(name), name, hist, x, scale)
        error = target - pred
        loss = np.maximum(TAU * error, (TAU - 1) * error)
        report[name] = {
            "mae": float(np.abs(error[:, 0]).mean()),
            "loss": float(loss.mean()),
            "covered": int((target[:, 0] <= pred[:, 1]).sum()),
        }
    return report


def main(archive):
    series, catalog = load_rows(archive)
    _, x, scale, target = examples(series, WINDOW, week(VALID))
    models = {method: fit(x, target / scale, method) for method in ("mlp", "rbf")}
    validation = evaluate(models, series, week(VALID), week(TEST))
    selected = min(validation, key=lambda key: validation[key]["loss"])
    test = evaluate(models, series, week(TEST), week(END))
    dates = [str(START + timedelta(weeks=i)) for i in range(week(TEST), week(END))]
    report = {
        "fitCount": len(x),
        "validationCount": len(series) * (week(TEST) - week(VALID)),
        "testCount": len(series) * len(dates),
        "validation": validation,
        "test": test,
        "selected": selected,
    }
    OUT.write_text(
        json.dumps(
            {"models": models, "catalog": catalog, "dates": dates, "report": report},
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main(sys.argv[1])
