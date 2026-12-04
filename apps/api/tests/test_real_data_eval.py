"""Offline CSV evaluation: validation, chronological scoring, no database."""

import random
from datetime import date, timedelta

import pytest

from tools.real_data import evaluate_csv as ev


def write(tmp_path, rows):
    path = tmp_path / "sales.csv"
    path.write_text(
        "date,sales_minor,status\n" + "".join(f"{d},{a},{s}\n" for d, a, s in rows),
        encoding="utf-8",
    )
    return path


def synthetic(days):
    rng = random.Random(3)
    start = date(2026, 1, 5)
    rows = []
    for k in range(days):
        day = start + timedelta(days=k)
        if day.weekday() == 6:
            rows.append((day, "", "closed"))
        elif k % 23 == 5:
            rows.append((day, "", "not_recorded"))
        else:
            rows.append(
                (day, int(300000 * (1 + day.weekday() / 10) * rng.uniform(0.8, 1.2)), "open")
            )
    return rows


def test_all_models_compared_on_open_days_only(tmp_path):
    result = ev.evaluate(ev.read_rows(write(tmp_path, synthetic(150))), weeks=6)
    names = {t["model"]: t for t in result["models"]}
    assert set(names) == set(ev.MODELS)
    assert all(names[m]["days"] > 0 for m in ev.MODELS)
    assert 0 <= names["mlp_range"]["interval_coverage"] <= 1
    # 6 test weeks, Sundays closed and some days not recorded are never scored.
    assert names["seasonal_naive_7"]["days"] < 42
    assert result["status_counts"]["closed"] > 0 and result["status_counts"]["not_recorded"] > 0
    assert "MAE" in ev.markdown(result)


def test_short_history_reports_models_without_scores(tmp_path):
    result = ev.evaluate(ev.read_rows(write(tmp_path, synthetic(40))), weeks=2)
    names = {t["model"]: t["days"] for t in result["models"]}
    assert names["conv1d"] == 0 and names["ridge"] == 0 and names["seasonal_naive_7"] > 0


@pytest.mark.parametrize(
    "rows,message",
    [
        ([("2026-01-05", "100", "open"), ("2026-01-07", "100", "open")], "consecutive"),
        ([("2026-01-05", "1.5", "open")], "whole number"),
        ([("2026-01-05", "100", "closed")], "closed day"),
        ([("2026-01-05", "100", "maybe")], "status"),
        ([("05.01.2026", "100", "open")], "YYYY-MM-DD"),
    ],
)
def test_bad_files_are_rejected_with_a_clear_message(tmp_path, rows, message):
    with pytest.raises(ev.InputError, match=message):
        ev.read_rows(write(tmp_path, rows))
