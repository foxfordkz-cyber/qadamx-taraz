"""Owner storefront: publish to a venue, keep a catalog, never touch another tenant."""

from uuid import UUID, uuid4

import pytest

from app.seed import demo_id
from app.storefront_routes import public_slug


def test_public_slug_is_latin_readable_and_unique_per_business():
    business = UUID("3f9a1c00-0000-4000-8000-000000000000")
    assert public_slug("Айгерім киім", business) == "aigerim-kiim-3f9a1c"
    assert public_slug("Қоңыр Өрік & Co.", business) == "qonyr-orik-co-3f9a1c"
    assert public_slug("🙂🙂", business) == "shop-3f9a1c"
    assert len(public_slug("x" * 300, business)) <= 67


@pytest.mark.postgres
def test_owner_publishes_shop_and_catalog_to_a_venue(ledger_api):
    api = ledger_api
    client, a, b = api["client"], api["a"], api["b"]
    created = client.post(
        "/api/v1/businesses",
        json={"name": "Айгерім киім", "category": "clothes"},
        headers={**a, "Idempotency-Key": "storefront-1"},
    )
    assert created.status_code == 201, created.text
    business = created.json()["id"]
    base = f"/api/v1/businesses/{business}/storefront"

    first = client.get(base, headers=a)
    assert first.status_code == 200
    assert first.json()["published"] is False and first.json()["public_path"] is None
    assert first.headers["cache-control"] == "no-store"
    assert client.get(base, headers=b).status_code == 404
    assert client.get(base).status_code == 401

    mart = str(demo_id("mart"))
    unknown = client.put(base, json={"venue_id": str(uuid4()), "published": True}, headers=a)
    assert unknown.status_code == 422 and unknown.json()["error"]["code"] == "VENUE_NOT_FOUND"
    assert (
        client.put(base, json={"venue_id": mart, "published": True}, headers=b).status_code == 404
    )

    body = {"venue_id": mart, "published": True, "description": "  Платья и костюмы  "}
    published = client.put(base, json=body, headers=a)
    assert published.status_code == 200, published.text
    data = published.json()
    assert data["published"] is True and data["venue_id"] == mart
    assert data["slug"].startswith("aigerim-kiim-") and data["description"] == "Платья и костюмы"
    assert data["public_path"] == f"/shops/{data['slug']}"
    assert client.put(base, json=body, headers=a).json() == data  # idempotent

    listed = client.get(f"/api/v1/businesses?venue_id={mart}").json()["items"]
    assert business in [row["id"] for row in listed]

    item = str(uuid4())
    item_path = f"/api/v1/businesses/{business}/catalog/{item}"
    payload = {"name": " Платье ", "price_minor": 1500000, "available": True}
    made = client.put(item_path, json=payload, headers=a)
    assert made.status_code == 201, made.text
    assert made.json()["name"] == "Платье" and made.json()["is_demo"] is False
    again = client.put(item_path, json=payload, headers=a)
    assert again.status_code == 200 and again.json() == made.json()
    assert client.put(item_path, json=payload, headers=b).status_code == 404
    bad = {"name": "Платье", "price_minor": -1}
    assert client.put(item_path, json=bad, headers=a).status_code == 422
    # Another tenant's item id cannot be taken over or deleted through one's own business.
    theirs = client.post(
        "/api/v1/businesses",
        json={"name": "B shop"},
        headers={**b, "Idempotency-Key": "storefront-b"},
    ).json()["id"]
    other_item = f"/api/v1/businesses/{theirs}/catalog/{item}"
    assert client.put(other_item, json=payload, headers=b).status_code == 404
    assert client.delete(other_item, headers=b).status_code == 404

    shop = client.get(f"/api/v1/businesses/{data['slug']}")
    assert shop.status_code == 200
    assert [row["name"] for row in shop.json()["catalog"]] == ["Платье"]
    assert shop.json()["description"] == "Платья и костюмы"

    assert client.delete(item_path, headers=b).status_code == 404
    assert client.delete(item_path, headers=a).status_code == 204
    assert client.delete(item_path, headers=a).status_code == 204
    assert client.get(f"/api/v1/businesses/{data['slug']}").json()["catalog"] == []

    hidden = client.put(base, json={**body, "published": False}, headers=a)
    assert hidden.json()["published"] is False and hidden.json()["slug"] == data["slug"]
    assert client.get(f"/api/v1/businesses/{data['slug']}").status_code == 404


@pytest.mark.postgres
def test_demo_businesses_stay_read_only(ledger_api):
    api = ledger_api
    base = f"/api/v1/businesses/{api['business']}"
    body = {"venue_id": str(demo_id("mart")), "published": False}
    reply = api["client"].put(f"{base}/storefront", json=body, headers=api["a"])
    assert reply.status_code == 409 and reply.json()["error"]["code"] == "DEMO_BUSINESS"
    item = {"name": "x"}
    reply = api["client"].put(f"{base}/catalog/{uuid4()}", json=item, headers=api["a"])
    assert reply.status_code == 409
