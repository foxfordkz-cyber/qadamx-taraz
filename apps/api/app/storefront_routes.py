"""Owner storefront: list the shop on the public map and keep its catalog.

Only the owner of the business can change it (membership check on every route). Publishing
makes the name, category, description and catalog public; ledger data never is.
"""

import re
import unicodedata
from uuid import UUID

from fastapi import APIRouter, Response
from sqlalchemy import select

from app import schemas
from app.errors import APIError
from app.models import Business, CatalogItem, Venue
from app.routers import DB, User
from app.services.ledger import require_membership
from app.storefront_schemas import (
    CatalogItemResponse,
    CatalogItemWrite,
    StorefrontResponse,
    StorefrontUpdate,
)

router = APIRouter(prefix="/api/v1", tags=["storefront"])
ERRORS = {status: {"model": schemas.ErrorResponse} for status in (404, 409, 422)}

_LATIN = str.maketrans(
    {
        "а": "a", "ә": "a", "б": "b", "в": "v", "г": "g", "ғ": "g", "д": "d", "е": "e",
        "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "i", "к": "k", "қ": "q", "л": "l",
        "м": "m", "н": "n", "ң": "n", "о": "o", "ө": "o", "п": "p", "р": "r", "с": "s",
        "т": "t", "у": "u", "ұ": "u", "ү": "u", "ф": "f", "х": "h", "һ": "h", "ц": "ts",
        "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "", "ы": "y", "і": "i", "ь": "", "э": "e",
        "ю": "yu", "я": "ya",
    }
)  # fmt: skip


def public_slug(name: str, business_id: UUID) -> str:
    """Readable latin slug plus a short id, e.g. 'aigerim-kiim-3f9a1c'."""
    text = unicodedata.normalize("NFKC", name).lower().translate(_LATIN)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:60].strip("-") or "shop"
    return f"{base}-{business_id.hex[:6]}"


def owned(db, business_id: UUID, user: UUID) -> Business:
    require_membership(db, business_id, user)
    business = db.get(Business, business_id)
    if business is None:
        raise APIError(404, "NOT_FOUND", "Business not found")
    return business


def state(business: Business) -> StorefrontResponse:
    return StorefrontResponse(
        business_id=business.id,
        published=business.is_public,
        venue_id=business.venue_id,
        slug=business.slug,
        public_path=f"/shops/{business.slug}" if business.is_public else None,
        description=business.description,
    )


@router.get(
    "/businesses/{id}/storefront",
    response_model=StorefrontResponse,
    responses=ERRORS,
    description="Whether this business is listed on the public site, and where.",
)
def get_storefront(id: UUID, db: DB, user: User, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return state(owned(db, id, user))


@router.put(
    "/businesses/{id}/storefront",
    response_model=StorefrontResponse,
    responses=ERRORS,
    description="Choose the venue and publish or hide the shop. Publishing gives the shop a "
    "readable public slug once; hiding keeps the slug, venue and catalog. Idempotent.",
)
def put_storefront(id: UUID, payload: StorefrontUpdate, db: DB, user: User):
    business = owned(db, id, user)
    if db.get(Venue, payload.venue_id) is None:
        raise APIError(422, "VENUE_NOT_FOUND", "Unknown venue")
    if business.is_demo:
        raise APIError(409, "DEMO_BUSINESS", "Demo businesses cannot be changed")
    business.venue_id = payload.venue_id
    business.description = payload.description
    if payload.published and business.slug.startswith("private-"):
        slug = public_slug(business.name, business.id)
        if db.scalar(select(Business.id).where(Business.slug == slug, Business.id != id)):
            slug = f"{slug}-{business.id.hex[6:10]}"
        business.slug = slug
    business.is_public = payload.published
    db.flush()
    result = state(business)
    db.commit()
    return result


def own_item(db, business_id: UUID, item_id: UUID) -> CatalogItem | None:
    item = db.get(CatalogItem, item_id)
    if item is not None and item.business_id != business_id:
        # Another tenant's id: answer as if it did not exist.
        raise APIError(404, "NOT_FOUND", "Catalog item not found")
    return item


@router.put(
    "/businesses/{id}/catalog/{item_id}",
    response_model=CatalogItemResponse,
    responses=ERRORS,
    description="Create or replace one catalog item; repeating the same request is harmless.",
)
def put_catalog_item(
    id: UUID, item_id: UUID, payload: CatalogItemWrite, db: DB, user: User, response: Response
):
    business = owned(db, id, user)
    if business.is_demo:
        raise APIError(409, "DEMO_BUSINESS", "Demo businesses cannot be changed")
    item = own_item(db, id, item_id)
    if item is None:
        item = CatalogItem(id=item_id, business_id=id, is_demo=False)
        db.add(item)
        response.status_code = 201
    item.name = payload.name
    item.price_minor = payload.price_minor
    item.available = payload.available
    db.flush()
    result = CatalogItemResponse.model_validate(item)
    db.commit()
    return result


@router.delete(
    "/businesses/{id}/catalog/{item_id}",
    status_code=204,
    responses=ERRORS,
    description="Remove one catalog item. Deleting an item that is already gone is a no-op.",
)
def delete_catalog_item(id: UUID, item_id: UUID, db: DB, user: User):
    business = owned(db, id, user)
    if business.is_demo:
        raise APIError(409, "DEMO_BUSINESS", "Demo businesses cannot be changed")
    item = own_item(db, id, item_id)
    if item is not None:
        db.delete(item)
        db.commit()
    return Response(status_code=204)
