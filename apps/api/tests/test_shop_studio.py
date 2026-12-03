from datetime import date, timedelta

from tools.shop_studio import plan_amounts, scan_shop


def test_scan_uses_only_own_history_and_an_independent_threshold():
    rows = [
        {
            "date": str(date(2020, 1, 1) + timedelta(days=i)),
            "sales_minor": (70000, 80000, 65000, 90000, 112000, 120000, 0)[i % 7],
        }
        for i in range(112)
    ]
    before = scan_shop(rows)
    assert before["state"] == "ready" and before["fit_days"] == 77
    assert len(before["windows"]) == 7
    after = scan_shop([*rows[:-1], {**rows[-1], "sales_minor": 10000000}])
    assert before["threshold"] == after["threshold"]
    assert after["windows"][0]["end"] == rows[-1]["date"] and after["windows"][0]["flagged"]
    assert scan_shop(rows[:90])["state"] == "short"
    assert scan_shop([{**r, "sales_minor": 0} for r in rows])["state"] == "sparse"


def test_language_plan_amounts_keep_units_and_filter_percentages():
    assert plan_amounts("Мақсат 20000, сатамын 12 500.50 теңгеге.") == {
        "20000": "20000",
        "12 500.50": "12500.5",
    }
    assert plan_amounts("50% и 20 мың, 1,5 тыс. на продажи") == {
        "20 мың": "20000",
        "1,5 тыс.": "1500",
    }
    assert plan_amounts("2 млн и 9999999999999999999999") == {"2 млн": "2000000"}
    assert plan_amounts("цель 2 миллиарда") == {}
