"""Real Kazakhstan data: committed stat.gov.kz files parse, cross-check and reproduce the report."""

import csv
import json
from pathlib import Path

import pytest

from tools.real_data import evaluate_monthly as ev

KZ = Path(__file__).resolve().parents[3] / "docs" / "real-data" / "kz"
RETAIL = KZ / "zhambyl_retail_monthly.csv"
WEB = Path(__file__).resolve().parents[2] / "web/src/features/seller/research/zhambylRetail.json"


def test_retail_series_is_complete_and_positive():
    months, values = ev.read_series(RETAIL)
    assert months[0] == "2014-01"
    assert len(months) == 154
    assert all(v > 0 for v in values)


def test_retail_matches_an_independent_official_publication():
    # gov.kz (akimat of Zhambyl region, 28.05.2025): retail Jan-Apr 2025 = 161.5 bn tenge.
    months, values = ev.read_series(RETAIL)
    by_month = dict(zip(months, values, strict=True))
    jan_apr = sum(by_month[f"2025-0{m}"] for m in range(1, 5))
    assert round(jan_apr / 1_000_000, 1) == 161.5


def test_every_file_has_a_checksummed_official_source():
    sources = json.loads((KZ / "SOURCES.json").read_text(encoding="utf-8"))
    assert {s["file"] for s in sources} == {
        "zhambyl_retail_monthly.csv",
        "zhambyl_cpi_monthly.csv",
        "zhambyl_markets_yearly.csv",
    }
    for source in sources:
        assert source["page"].startswith("https://stat.gov.kz/")
        assert len(source["sha256_raw"]) == 64
        with open(KZ / source["file"], newline="", encoding="utf-8") as handle:
            assert len(list(csv.DictReader(handle))) == source["rows"]


def test_evaluation_report_and_web_file_are_reproducible():
    months, values = ev.read_series(RETAIL)
    result = ev.evaluate(months, values)
    saved = json.loads((KZ / "evaluation.json").read_text(encoding="utf-8"))
    web = json.loads(WEB.read_text(encoding="utf-8"))
    assert result["summary"] == saved["summary"] == web["summary"]
    assert web["series"][-1] == [months[-1], values[-1]]
    assert ev.seasonality(months, values) == web["seasonality"]
    # The seasonal model with trend must beat both naive baselines on real data.
    mape = {k: v["mape_pct"] for k, v in result["summary"].items()}
    assert mape["seasonal_with_trend"] < mape["seasonal_naive_12"] < mape["naive_last_month"]


def test_forecasts_use_only_earlier_months():
    months, values = ev.read_series(RETAIL)
    changed = values[:-1] + [values[-1] * 10]
    before = ev.evaluate(months, values)["rows"][-1]
    after = ev.evaluate(months, changed)["rows"][-1]
    assert {k: before[k] for k in ev.MODELS} == {k: after[k] for k in ev.MODELS}


def test_gaps_and_non_positive_values_are_rejected(tmp_path):
    path = tmp_path / "s.csv"
    path.write_text("month,retail_thousand_kzt\n2024-01,5\n2024-03,6\n", encoding="utf-8")
    with pytest.raises(ValueError, match="gap"):
        ev.read_series(path)
    path.write_text("month,retail_thousand_kzt\n2024-01,5\n2024-02,0\n", encoding="utf-8")
    with pytest.raises(ValueError, match="positive"):
        ev.read_series(path)
