import json
import subprocess
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.export_daily_totals import (
    CONSENT_VERSION,
    ExportRefused,
    check_consent,
    ensure_ignored,
    export_daily_totals,
)
from tests.test_research_api import sale

pytestmark = pytest.mark.postgres


def consent(api, **changes):
    value = dict(
        consent_version=CONSENT_VERSION,
        business_id=str(api["business"]),
        consented_at="2026-10-24T10:00:00+05:00",
    )
    return value | changes


def test_consent_validation(ledger_api):
    api = ledger_api
    check_consent(consent(api), api["business"])
    for bad in (
        dict(consent_version="old"),
        dict(business_id="00000000-0000-4000-8000-000000000000"),
        dict(withdrawn=True),
        dict(consented_at="yesterday"),
    ):
        with pytest.raises(ExportRefused):
            check_consent(consent(api, **bad), api["business"])


def test_export_has_only_date_and_amount_and_refuses_demo(ledger_api):
    api = ledger_api
    start = datetime(2026, 10, 1, 12, tzinfo=UTC)
    for i in range(5):
        sale(api, start + timedelta(days=i), 1000 + i, 1000 + i)
    with Session(api["engine"]) as db:
        with pytest.raises(ExportRefused, match="demo"):
            export_daily_totals(db, api["business"], consent(api))
        db.rollback()
        rows, report = export_daily_totals(db, api["business"], consent(api), allow_demo=True)
        db.rollback()
    assert rows and all(set(row) == {"date", "sales_minor"} for row in rows)
    assert all(isinstance(row["sales_minor"], int) for row in rows)
    assert report["status"] == "insufficient_data" and report["required_days"] == 98
    assert report["observed_days"] == len(rows) < 98
    assert "Synthetic research fixture" not in json.dumps(rows)


def test_export_refuses_unknown_business(ledger_api):
    api = ledger_api
    ghost = "00000000-0000-4000-8000-0000000000aa"
    with Session(api["engine"]) as db, pytest.raises(ExportRefused):
        export_daily_totals(db, ghost, consent(api, business_id=ghost))


def test_export_does_not_write(ledger_api):
    api = ledger_api
    with Session(api["engine"]) as db:
        before = db.execute(text("SELECT count(*) FROM qadam.operations")).scalar()
        export_daily_totals(db, api["business"], consent(api), allow_demo=True)
        db.rollback()
        assert db.execute(text("SELECT count(*) FROM qadam.operations")).scalar() == before


def test_output_must_be_git_ignored(tmp_path):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    (tmp_path / ".gitignore").write_text("private-exports/\n")
    (tmp_path / "private-exports").mkdir()
    ensure_ignored(tmp_path / "private-exports" / "a.json")
    with pytest.raises(ExportRefused):
        ensure_ignored(tmp_path / "a.json")
