from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest

pytestmark = pytest.mark.postgres
BODY = dict(name="Асқар дүкені", category="food")


def headers(signing, user=None):
    return {"Authorization": "Bearer " + signing[1](user or uuid4())}


def test_requires_authentication_and_validates(ledger_api, signing):
    c = ledger_api["client"]
    assert c.post("/api/v1/me/business", json=BODY).status_code == 401
    h = headers(signing)
    for bad in (
        dict(BODY, category="weapons"),
        dict(BODY, name="x"),
        dict(BODY, user_id=str(uuid4())),  # identity can never come from the body
        dict(BODY, is_demo=True),
        {},
    ):
        assert c.post("/api/v1/me/business", json=bad, headers=h).status_code == 422


def test_creates_one_own_business_idempotently(ledger_api, signing):
    c = ledger_api["client"]
    user = uuid4()
    h = headers(signing, user)
    assert c.get("/api/v1/me", headers=h).json()["businesses"] == []
    first = c.post("/api/v1/me/business", json=BODY, headers=h)
    assert first.status_code == 201
    again = c.post("/api/v1/me/business", json=dict(name="Басқа", category="home"), headers=h)
    assert again.status_code == 200 and again.json()["id"] == first.json()["id"]
    me = c.get("/api/v1/me", headers=h).json()
    assert [b["id"] for b in me["businesses"]] == [first.json()["id"]]
    assert me["businesses"][0]["role"] == "owner"
    assert first.json()["slug"].startswith("askar-dukeni-")


def test_parallel_requests_create_a_single_business(ledger_api, signing):
    c = ledger_api["client"]
    h = headers(signing)
    with ThreadPoolExecutor(6) as pool:
        results = list(
            pool.map(lambda _: c.post("/api/v1/me/business", json=BODY, headers=h), range(6))
        )
    assert {r.status_code for r in results} <= {200, 201}
    assert len({r.json()["id"] for r in results}) == 1
    assert len(c.get("/api/v1/me", headers=h).json()["businesses"]) == 1


def test_tenant_isolation_between_new_sellers_and_demo_data(ledger_api, signing):
    api = ledger_api
    c = api["client"]
    ha, hb = headers(signing), headers(signing)
    a = c.post("/api/v1/me/business", json=BODY, headers=ha).json()
    b = c.post("/api/v1/me/business", json=dict(BODY, name="Әсел дүкені"), headers=hb).json()
    assert a["id"] != b["id"]
    for path in ("summary", "customers", "analytics", "research/forecast"):
        assert c.get(f"/api/v1/businesses/{a['id']}/{path}", headers=ha).status_code == 200
        # B and the seeded demo owner cannot read A; A cannot read B or the demo shop.
        assert c.get(f"/api/v1/businesses/{a['id']}/{path}", headers=hb).status_code == 404
        assert c.get(f"/api/v1/businesses/{a['id']}/{path}", headers=api["a"]).status_code == 404
        assert c.get(f"/api/v1/businesses/{b['id']}/{path}", headers=ha).status_code == 404
        assert c.get(f"/api/v1/businesses/{api['business']}/{path}", headers=ha).status_code == 404
    # A sale in A's shop is invisible to B.
    sale = dict(kind="sale", description="Test", total_minor=5000, received_minor=5000)
    posted = c.post(
        f"/api/v1/businesses/{a['id']}/operations",
        json=sale,
        headers=dict(ha, **{"Idempotency-Key": str(uuid4())}),
    )
    assert posted.status_code in (200, 201), posted.text
    assert c.get(f"/api/v1/businesses/{b['id']}/summary", headers=hb).json()["sales_minor"] == 0


def test_public_showcase_hides_the_sellers_venue_but_lists_the_shop(ledger_api, signing):
    c = ledger_api["client"]
    c.post("/api/v1/me/business", json=BODY, headers=headers(signing))
    venues = c.get("/api/v1/venues").json()["items"]
    assert len(venues) == 3 and all(v["slug"] != "independent-sellers" for v in venues)
    shops = c.get("/api/v1/businesses", params={"q": "Асқар"}).json()["items"]
    assert shops and shops[0]["is_demo"] is False
