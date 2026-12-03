import json
from datetime import date, timedelta

from tools.coursework_lab import DATA, days, forecast, retrieve


def test_extended_calendar_is_disjoint_and_matches_workbook_meaning():
    rows = days()
    assert len(rows) == 738
    assert sum(r["period"] == "extension" for r in rows) == 365
    for i, row in enumerate(rows):
        assert row["date"] == str(date(2009, 12, 1) + timedelta(days=i))
        assert (float(row["sales_gbp"]) == 0) == bool(int(row["no_retained_sales"]))


def test_recursive_inference_reproduces_frozen_pytorch_checkpoint():
    ref = json.loads((DATA / "reference.json").read_text())
    thirty = forecast(30)
    assert forecast(7)["rows"] == thirty["rows"][:7]
    assert len(thirty["rows"]) == len(ref) == 30
    assert max(abs(r["gru"] - v) for r, v in zip(thirty["rows"], ref, strict=True)) < 0.01


def test_evidence_filters_date_level_and_reports_missing_evidence():
    assert retrieve("2010-05 бойынша сатылым", "kk")[0][0] == "2010-05"
    assert retrieve("2010-05-05", "ru")[0][0] == "2010-05-05"
    assert retrieve("2026-05-12", "ru") == []
    assert retrieve("погода", "ru") == []
    assert retrieve("30 күндік болжам қатесі қандай?", "kk")[0][0] == "metrics30"


def test_documents_are_retrieved_across_languages_and_topics():
    for q, prefix in [
        ("Қарыздың жасы қалай есептеледі?", "analytics-"),
        ("Как проверить результат повторного создания клиента?", "customers-"),
        ("Как при валидации исключили утечку будущего?", "page-15-"),
        ("Дауыс нобайы қалай расталады?", "voice-"),
    ]:
        docs = retrieve(q, "kk")
        assert any(p[0].startswith(prefix) for p in docs)
        assert all(p[4].startswith("/local/research-sources/") for p in docs)
