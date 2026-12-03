"""Export anonymized daily sales totals for ONE consenting business.

Output is a JSON array of {date, sales_minor} only: no customer names, phones,
descriptions, audio or operation ids. It is the exact input format of
``python -m app.evaluate_research --input``. The file must be written to a
git-ignored location (default folder: ``private-exports/``) and is never committed.
Reads only (read-only transaction); never writes to the database.
"""

import argparse
import json
import os
import subprocess
from datetime import datetime
from pathlib import Path
from uuid import UUID

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from app.config import Settings
from app.services.forecasting import MIN_TRAIN
from app.services.research import FORECAST_QUERY

CONSENT_VERSION = "research-consent-v1"


class ExportRefused(Exception):
    pass


def check_consent(consent, business_id):
    """The consent record is a small JSON file filled in after the owner agreed
    to the text in docs/research-consent.md (RU and KZ)."""
    if consent.get("consent_version") != CONSENT_VERSION:
        raise ExportRefused(f"consent_version must be {CONSENT_VERSION}")
    if consent.get("business_id") != str(business_id):
        raise ExportRefused("consent record belongs to another business")
    if consent.get("withdrawn") is True:
        raise ExportRefused("consent was withdrawn")
    try:
        datetime.fromisoformat(str(consent.get("consented_at")))
    except ValueError as error:
        raise ExportRefused("consented_at must be an ISO date-time") from error


def export_daily_totals(db, business_id, consent, *, horizon=7, allow_demo=False):
    check_consent(consent, business_id)
    db.execute(text("SET TRANSACTION READ ONLY"))
    row = db.execute(FORECAST_QUERY, dict(business_id=business_id, as_of=None)).mappings().first()
    if row is None:
        raise ExportRefused("business not found")
    if row["is_demo"] and not allow_demo:
        raise ExportRefused("demo businesses are synthetic; pass --allow-demo to export anyway")
    rows = [
        dict(date=str(item["date"]), sales_minor=int(item["sales_minor"]))
        for item in row["history"]
    ]
    required = MIN_TRAIN + 2 * horizon
    return rows, dict(
        observed_days=len(rows),
        required_days=required,
        status="insufficient_data" if len(rows) < required else "eligible",
        is_demo=bool(row["is_demo"]),
    )


def ensure_ignored(path):
    """Refuse to write where Git would track the file."""
    probe = subprocess.run(
        ["git", "check-ignore", "-q", str(path)], cwd=path.parent, capture_output=True
    )
    if probe.returncode == 128:  # not inside a Git work tree: nothing to leak into
        return
    if probe.returncode != 0:
        raise ExportRefused(f"{path} is not git-ignored; use the private-exports/ folder")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--business-id", type=UUID, required=True)
    parser.add_argument("--consent-file", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--horizon", type=int, choices=[7, 30], default=7)
    parser.add_argument("--allow-demo", action="store_true")
    args = parser.parse_args()
    consent = json.loads(args.consent_file.read_text(encoding="utf-8"))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    ensure_ignored(args.output.resolve())
    engine = create_engine(Settings().postgres_url(), pool_pre_ping=True)
    with Session(engine) as db:
        rows, report = export_daily_totals(
            db, args.business_id, consent, horizon=args.horizon, allow_demo=args.allow_demo
        )
        db.rollback()
    fd = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        json.dump(rows, handle, ensure_ascii=False)
        handle.write("\n")
    print(json.dumps(report))
    if report["status"] == "insufficient_data":
        print(
            "Not enough complete days: the forecast will report insufficient data; "
            "label every experiment as public or synthetic."
        )


if __name__ == "__main__":
    main()
