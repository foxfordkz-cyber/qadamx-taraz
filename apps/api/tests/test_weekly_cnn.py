from datetime import date, timedelta
from decimal import Decimal

from tools import weekly_cnn
from tools.coursework_lab import days


def ledger(n):
    return [
        {
            "date": str(date(2026, 1, 1) + timedelta(days=i)),
            "sales_minor": (44000, 51000, 10000, 32000, 14100, 500, 60000)[i % 7],
        }
        for i in range(n)
    ]


def test_store_data_conditions_and_weekly_baseline():
    assert weekly_cnn.evaluate_week(ledger(111), "KZT")["state"] == "short"
    assert (
        weekly_cnn.evaluate_week([{**r, "sales_minor": 0} for r in ledger(140)], "KZT")["state"]
        == "sparse"
    )
    data = ledger(112)
    report = weekly_cnn.evaluate_week(data, "KZT")
    assert report["currency"] == "KZT" and report["fit_days"] == 84
    assert report["metrics"]["weekly"] == {"mae": 0, "rmse": 0}
    assert report["selected"] == "weekly"
    assert [r["weekly"] for r in report["week"]] == [r["sales_minor"] for r in data[-7:]]
    assert report["week"][0]["date"] > data[-1]["date"]
    assert all(
        isinstance(r["cnn"], int) and r["cnn"] >= 0 and "actual" not in r for r in report["week"]
    )


def test_validation_fit_and_windows_stop_at_each_origin(monkeypatch):
    data = ledger(140)
    for i, row in enumerate(data):
        row["sales_minor"] += i
    series = [r["sales_minor"] for r in data]
    fits, windows = [], []
    model = weekly_cnn.WeeklyCNN

    class ObservedModel(model):
        def __init__(self, amounts):
            fits.append(amounts.copy())
            super().__init__(amounts)

        def predict(self, window):
            windows.append(window.copy())
            return super().predict(window)

    monkeypatch.setattr(weekly_cnn, "WeeklyCNN", ObservedModel)
    weekly_cnn.evaluate_week(data, "KZT")
    assert fits == [series[:-28], series]
    assert windows == [series[end - 14 : end] for end in range(len(data) - 28, len(data) + 1, 7)]


def test_public_replay_and_independent_holdout_scores():
    report = weekly_cnn.public_replay()
    assert report["currency"] == "GBP"
    assert (report["fit_days"], report["available"]) == (315, 343)
    assert report["validation_end"] < report["week"][0]["date"]
    observed = [int(Decimal(r["sales_gbp"]) * 100) for r in days() if r["period"] == "test"][:7]
    assert [d["actual"] for d in report["week"]] == observed
    for method in ("cnn", "weekly"):
        errors = [d[method] - actual for d, actual in zip(report["week"], observed, strict=True)]
        assert report["test_metrics"][method]["mae"] == round(sum(map(abs, errors)) / 7, 3)
    assert report["week"][0]["cnn"] != report["week"][0]["weekly"]
