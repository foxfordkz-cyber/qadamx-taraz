"""Prepare public aggregate files from the approved coursework archive and UCI Online Retail II.
Usage: python scripts/build_coursework_data.py Coursework_Submission.zip online+retail+ii.zip
Build dependency: openpyxl. No transaction or customer identifiers are exported.
"""

import csv
import hashlib
import io
import json
import struct
import sys
import zipfile
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from statistics import mean, pstdev

import openpyxl

output = Path(__file__).resolve().parents[1] / "apps/api/tools/research_data"
output.mkdir(exist_ok=True)
with zipfile.ZipFile(sys.argv[1]) as submission:
    base = submission.read("research/data/daily_sales.csv")
    lock = json.loads(submission.read("research/results/selection_lock.json"))
    assert hashlib.sha256(base).hexdigest() == lock["data_sha256"]
    assert (lock["demo_model"], lock["demo_seed"]) == ("GRU", 42)
    original = list(csv.DictReader(io.StringIO(base.decode("utf8"))))
    before = [
        float(row["sales_gbp"]) for row in original if row["date"] < lock["test_origin"]
    ]
    with zipfile.ZipFile(
        io.BytesIO(submission.read("research/results/models/GRU_42.pt"))
    ) as ck:
        # Only known little-endian float storages, never deserialize pickle.
        assert ck.read("GRU_42/byteorder") == b"little"
        weights = [
            struct.unpack(f"<{n}f", ck.read(f"GRU_42/data/{i}"))
            for i, n in enumerate([96, 3072, 96, 96, 39, 1])
        ]
    model = dict(
        weights=weights,
        mean=mean(before),
        std=pstdev(before),
        origin=lock["test_origin"],
    )
    (output / "gru42.json").write_text(json.dumps(model, separators=(",", ":")))
    preds = csv.DictReader(
        io.StringIO(submission.read("research/results/predictions.csv").decode())
    )
    reference = [
        float(r["prediction_gbp"])
        for r in preds
        if r["model"] == "GRU" and r["seed"] == "42"
    ]
    assert len(reference) == 30
    (output / "reference.json").write_text(json.dumps(reference))

with zipfile.ZipFile(sys.argv[2]) as archive:
    with archive.open("online_retail_II.xlsx") as stream:
        sheet = openpyxl.load_workbook(
            io.BytesIO(stream.read()), read_only=True, data_only=True
        ).worksheets[0]
        rows = sheet.values
        headers = list(next(rows))
        assert headers == [
            "Invoice",
            "StockCode",
            "Description",
            "Quantity",
            "InvoiceDate",
            "Price",
            "Customer ID",
            "Country",
        ], headers
        seen = set()
        sums = defaultdict(Decimal)
        for row in rows:
            invoice, _, _, qty, dt, price, _, country = row
            if not dt or not date(2009, 12, 1) <= dt.date() < date(2010, 12, 1):
                continue
            if (
                country != "United Kingdom"
                or str(invoice).upper().startswith("C")
                or qty <= 0
                or price <= 0
            ):
                continue
            if row in seen:
                continue
            seen.add(row)
            sums[dt.date()] += Decimal(str(price)) * qty

with (output / "daily.csv").open("w", encoding="utf8", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["date", "sales_gbp", "period", "source", "no_retained_sales"])
    start = date(2009, 12, 1)
    for i in range(365):
        day = start + timedelta(days=i)
        writer.writerow(
            [
                day,
                f"{sums.get(day, 0):.2f}",
                "extension",
                "UCI-502",
                int(day not in sums),
            ]
        )
    for r in original:
        d, v = r["date"], r["sales_gbp"]
        split = (
            "train"
            if d < "2011-09-10"
            else "validation"
            if d < lock["test_origin"]
            else "test"
        )
        writer.writerow([d, v, split, "UCI-352", int(float(v) == 0)])
print(
    "365 additional calendar days,",
    len(original),
    "coursework days;",
    len(seen),
    "retained extension lines",
)
