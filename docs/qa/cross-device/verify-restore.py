import hashlib
import json
from pathlib import Path

from sqlalchemy import create_engine, inspect, text


def snapshot(database):
    engine = create_engine(f"postgresql+psycopg://postgres@127.0.0.1:55444/{database}")
    try:
        tables = {}
        with engine.connect() as db:
            for name in sorted(inspect(engine).get_table_names(schema="qadam")):
                assert name.replace("_", "").isalnum()
                rows = (
                    db.execute(text(f"SELECT to_jsonb(t) FROM qadam.{name} t"))
                    .scalars()
                    .all()
                )
                canonical = "\n".join(
                    sorted(
                        json.dumps(row, sort_keys=True, ensure_ascii=False)
                        for row in rows
                    )
                )
                tables[name] = {
                    "count": len(rows),
                    "sha256": hashlib.sha256(canonical.encode()).hexdigest(),
                }
            money = dict(
                db.execute(
                    text(
                        "SELECT count(*) AS operations, sum(o.sales_delta_minor)::bigint AS sales, sum(o.receipts_delta_minor)::bigint AS receipts, sum(o.sales_delta_minor-o.receipts_delta_minor)::bigint AS debt FROM qadam.operations o JOIN qadam.businesses b ON b.id=o.business_id WHERE NOT b.is_public"
                    )
                )
                .mappings()
                .one()
            )
            migration = db.execute(
                text("SELECT version_num FROM alembic_version")
            ).scalar_one()
        return {"tables": tables, "money": money, "migration": migration}
    finally:
        engine.dispose()


original = snapshot("qadam_research_browser_cross_device_test")
restored = snapshot("cross_device_restore_test")
assert original == restored
assert original["money"] == {
    "operations": 4,
    "sales": 420000,
    "receipts": 220000,
    "debt": 200000,
}
assert original["migration"] == "0010_owner_onboarding"
result = {
    "source": "Synthetic disposable PostgreSQL after clean restart + pg_dump/pg_restore. Not managed-cloud backup acceptance.",
    "match": True,
    **original,
}
Path("docs/qa/cross-device/restart-restore.json").write_text(
    json.dumps(result, indent=2) + "\n", encoding="utf-8"
)
print(
    json.dumps(
        {
            "match": True,
            "tables": len(original["tables"]),
            "money": original["money"],
            "migration": original["migration"],
        }
    )
)
