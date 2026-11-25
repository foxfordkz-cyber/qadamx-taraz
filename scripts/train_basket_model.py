"""Train the local Qadam basket recommender. Usage: python scripts/train_basket_model.py UCI_502.zip

Build dependencies: numpy, openpyxl. Source: D. Chen, Online Retail II, UCI, CC BY 4.0.
Runtime inference needs only the exported weights. No receipt or customer IDs are exported.
"""

import io
import json
import re
import sys
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import numpy as np
import openpyxl

N = 120
SEED = 42
OUT = (
    Path(__file__).resolve().parents[1]
    / "apps/web/src/features/seller/research/basket-model.json"
)


def receipts(path):
    baskets = defaultdict(set)
    names = defaultdict(Counter)
    cutoff = date(2010, 11, 1)
    with zipfile.ZipFile(path) as archive:
        book = openpyxl.load_workbook(
            io.BytesIO(archive.read("online_retail_II.xlsx")),
            read_only=True,
            data_only=True,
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
        for invoice, sku, name, qty, dt, price, _, country in rows:
            sku = str(sku).upper().strip()
            if (
                country != "United Kingdom"
                or not str(invoice).isdigit()
                or not name
                or not re.fullmatch(r"[0-9]{5}[A-Z]?", sku)
                or not dt
                or not qty
                or qty <= 0
                or not price
                or price <= 0
            ):
                continue
            day = dt.date()
            if not date(2009, 12, 1) <= day < date(2010, 12, 1):
                continue
            baskets[(day, str(invoice))].add(sku)
            if day < cutoff:
                names[sku][str(name).strip()] += 1
        book.close()
    support = Counter(
        sku for (day, _), skus in baskets.items() if day < cutoff for sku in skus
    )
    keys = sorted(support, key=lambda sku: (-support[sku], sku))[:N]
    ids = {sku: i for i, sku in enumerate(keys)}
    catalog = [
        {"sku": sku, "name": names[sku].most_common(1)[0][0], "count": support[sku]}
        for sku in keys
    ]
    train, test = [], []
    for (day, _), skus in sorted(baskets.items()):
        items = sorted(ids[sku] for sku in skus if sku in ids)
        if len(items) >= 2:
            (train if day < cutoff else test).append(items)
    return train, test, catalog


def masks(baskets, rng):
    # One equally weighted example per receipt. Hidden items share the target mass.
    x = np.zeros((len(baskets), N), dtype=np.float32)
    y = np.zeros_like(x)
    for row, items in enumerate(baskets):
        order = rng.permutation(items)
        shown = rng.integers(1, min(3, len(order) - 1) + 1)
        x[row, order[:shown]] = 1 / shown
        y[row, order[shown:]] = 1 / (len(order) - shown)
    return x, y


def forward(x, params):
    embedding, kernel, bias, head, intercept = params
    pooled = x @ embedding
    hidden = np.maximum(pooled @ kernel + bias, 0)
    return pooled, hidden, hidden @ head + intercept


def fit(train):
    rng = np.random.default_rng(SEED)

    def matrix(rows, cols):
        return (rng.normal(size=(rows, cols)) * (2 / rows) ** 0.5).astype(np.float32)

    params = [
        matrix(N, 24),
        matrix(24, 48),
        np.zeros(48, np.float32),
        matrix(48, N),
        np.zeros(N, np.float32),
    ]
    first = [np.zeros_like(p) for p in params]
    second = [np.zeros_like(p) for p in params]
    step = 0
    for _ in range(20):
        inputs, targets = masks(train, rng)
        for indices in np.array_split(
            rng.permutation(len(train)), (len(train) + 127) // 128
        ):
            x, y = inputs[indices], targets[indices]
            pooled, hidden, logits = forward(x, params)
            logits[x > 0] = -1e9
            weights = np.exp(logits - logits.max(axis=1, keepdims=True))
            delta = (weights / weights.sum(axis=1, keepdims=True) - y) / len(indices)
            dh = (delta @ params[3].T) * (hidden > 0)
            gradients = [
                x.T @ (dh @ params[1].T),
                pooled.T @ dh,
                dh.sum(axis=0),
                hidden.T @ delta,
                delta.sum(axis=0),
            ]
            step += 1
            for p, m, v, g in zip(params, first, second, gradients, strict=True):
                m *= 0.9
                m += 0.1 * g
                v *= 0.999
                v += 0.001 * g * g
                p -= (
                    0.004
                    * (m / (1 - 0.9**step))
                    / (np.sqrt(v / (1 - 0.999**step)) + 1e-8)
                )
    return params


def top3(scores, x):
    scores[x > 0] = -np.inf
    return np.argsort(-scores, axis=1, kind="stable")[:, :3]


def main(path):
    train, test, catalog = receipts(path)
    params = fit(train)
    # Evaluate the actual shipped (six-decimal) parameters in double precision.
    params = [p.astype(float).round(6) for p in params]
    x, y = masks(test, np.random.default_rng(73))
    pred = top3(forward(x.astype(float), params)[2], x)
    frequency = np.array([item["count"] for item in catalog], dtype=float)
    popular = top3(np.tile(frequency, (len(test), 1)), x)
    presence = np.zeros((len(train), N), dtype=float)
    for row, items in enumerate(train):
        presence[row, items] = 1
    pairs = presence.T @ presence
    norm = np.sqrt(np.outer(frequency, frequency))
    pair_rank = top3(x @ (pairs / norm), x)

    def hits(rank):
        return int(np.any(np.take_along_axis(y, rank, axis=1) > 0, axis=1).sum())

    metrics = {
        "train": len(train),
        "test": len(test),
        "neural": hits(pred),
        "popular": hits(popular),
        "pair": hits(pair_rank),
    }
    examples = [
        {
            "visible": np.flatnonzero(x[i]).tolist(),
            "hidden": np.flatnonzero(y[i]).tolist(),
            "expected": pred[i].tolist(),
        }
        for i in range(min(6, len(test)))
    ]
    artifact = {
        "catalog": catalog,
        "params": [p.tolist() for p in params],
        "metrics": metrics,
        "examples": examples,
    }
    OUT.write_text(json.dumps(artifact, separators=(",", ":")) + "\n", encoding="utf-8")
    print(metrics)


if __name__ == "__main__":
    main(sys.argv[1])
