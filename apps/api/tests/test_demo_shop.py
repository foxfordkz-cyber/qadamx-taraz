"""Synthetic demo shop SQL: ledger invariants hold through the API, removal is scoped."""

from datetime import date

import pytest
from sqlalchemy import text

from tools import demo_shop


def run(engine, sql):
    with engine.connect() as conn:
        conn.connection.driver_connection.execute(sql)  # psycopg runs the whole script


@pytest.mark.postgres
def test_demo_shop_is_consistent_and_removed_alone(ledger_api):
    api = ledger_api
    owner = api["owner_a"]
    business = demo_shop.ids(owner)
    sql = demo_shop.create_sql(owner, date(2026, 12, 4))
    assert len(sql) < 20_000  # small enough to paste into any SQL console
    run(api["engine"], sql)
    with pytest.raises(Exception, match="run remove first"):
        run(api["engine"], sql)
    with api["engine"].connect() as conn:
        per_sale = conn.execute(
            text(
                "select sale_id, sum(sales_delta_minor) s, sum(receipts_delta_minor) r "
                "from qadam.operations where business_id = :b group by sale_id"
            ),
            {"b": business},
        ).all()
        days = conn.scalar(
            text(
                "select count(distinct (created_at at time zone 'Asia/Almaty')::date) "
                "from qadam.operations where business_id = :b"
            ),
            {"b": business},
        )
        kinds = dict(
            conn.execute(
                text(
                    "select kind, count(*) from qadam.operations where business_id = :b "
                    "group by kind"
                ),
                {"b": business},
            ).all()
        )
        customers = conn.scalar(
            text("select count(*) from qadam.customers where business_id = :b"), {"b": business}
        )
    assert all(0 <= r <= s for _, s, r in per_sale)  # never negative, never overpaid
    assert days > 120 and customers == 60
    assert kinds["sale"] > 600 and kinds["repayment"] > 50 and kinds["reversal"] == 6
    me = api["client"].get("/api/v1/me", headers=api["a"]).json()
    shop = next(b for b in me["businesses"] if b["id"] == str(business))
    assert shop["is_demo"] is True and shop["name"] == "Демо дүкен"
    base = f"/api/v1/businesses/{business}"
    assert api["client"].get(base + "/today", headers=api["b"]).status_code == 404
    for path in ("/today", "/analytics?days=30", "/customers", "/operations?outstanding_only=true"):
        assert api["client"].get(base + path, headers=api["a"]).status_code == 200, path
    other = api["client"].get(f"/api/v1/businesses/{api['business']}/customers", headers=api["a"])
    run(api["engine"], demo_shop.remove_sql(owner))
    with api["engine"].connect() as conn:
        left = conn.scalar(
            text("select count(*) from qadam.operations where business_id = :b"), {"b": business}
        )
    assert left == 0
    after = api["client"].get(f"/api/v1/businesses/{api['business']}/customers", headers=api["a"])
    assert after.json() == other.json()  # the owner's other shop is untouched
