from datetime import date, timedelta

from tools import range_mlp

PATTERN = (44000, 51000, 10000, 32000, 14100, 500, 60000)


def ledger(n, start=date(2026, 1, 1)):
    return [
        {"date": str(start + timedelta(days=i)), "sales_minor": PATTERN[(start.weekday() + i) % 7]}
        for i in range(n)
    ]


def test_short_and_sparse_histories_are_not_forecast():
    assert range_mlp.forecast_range(ledger(27), "KZT")["state"] == "short"
    zero = [{**r, "sales_minor": 0} for r in ledger(60)]
    assert range_mlp.forecast_range(zero, "KZT")["state"] == "sparse"


def test_forecast_has_ordered_integer_range_after_the_last_day():
    data = ledger(60)
    report = range_mlp.forecast_range(data, "KZT")
    assert report["state"] == "ready" and report["currency"] == "KZT"
    assert report["holdout_days"] == 14 and report["coverage"] == 0.8
    assert len(report["week"]) == 7 and report["week"][0]["date"] > data[-1]["date"]
    for day in report["week"]:
        assert all(isinstance(day[k], int) for k in ("forecast", "low", "high"))
        assert 0 <= day["low"] <= day["forecast"] <= day["high"]
        assert day["high"] - day["forecast"] == report["margin"]
    assert report["mae"]["last_week"] == 0  # a perfectly weekly shop: the reference wins
    assert report["better_than_last_week"] is False


def test_result_is_deterministic():
    data = ledger(50)
    assert range_mlp.forecast_range(data, "KZT") == range_mlp.forecast_range(data, "KZT")
