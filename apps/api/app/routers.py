from datetime import date as Date
from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import schemas
from app.analytics_schemas import AnalyticsResponse
from app.auth import current_user
from app.db import session_for_request
from app.errors import APIError
from app.localization import Language, localized
from app.models import Business, CatalogItem, Membership
from app.services import analytics, customers, ledger
from app.services import businesses as owner_businesses

router = APIRouter(prefix="/api/v1")
DB = Annotated[Session, Depends(session_for_request)]
User = Annotated[UUID, Depends(current_user)]
Key = Annotated[
    str, Header(alias="Idempotency-Key", min_length=1, max_length=200, pattern=r"^[!-~]+$")
]
OptionalKey = Annotated[
    str | None,
    Header(alias="Idempotency-Key", min_length=1, max_length=200, pattern=r"^[!-~]+$"),
]
Limit = Annotated[int, Query(ge=1, le=100)]


@router.get("/me", response_model=schemas.MeResponse, tags=["auth"])
def me(db: DB, user: User, lang: Language | None = None):
    businesses = db.scalars(
        select(Business)
        .join(Membership, Membership.business_id == Business.id)
        .where(Membership.user_id == user, Membership.role == "owner")
        .order_by(Business.id)
    ).all()
    return schemas.MeResponse(
        id=user, businesses=[localized(row, schemas.BusinessMembership, lang) for row in businesses]
    )


@router.post(
    "/businesses",
    response_model=schemas.BusinessMembership,
    status_code=201,
    tags=["onboarding"],
    description="Create a private business and owner membership atomically. "
    "Required Idempotency-Key scopes retries to the authenticated user. "
    "No public listing is created.",
)
def create_business(payload: schemas.BusinessCreate, db: DB, user: User, key: Key):
    result = owner_businesses.create(db, user, key, payload)
    db.commit()
    return result


@router.get(
    "/business-creation-result",
    response_model=schemas.BusinessCreationResult,
    tags=["onboarding"],
    description="Recover this user's creation by Idempotency-Key. "
    "not_observed is not proof that an in-flight request failed.",
)
def business_creation_result(db: DB, user: User, key: Key):
    return owner_businesses.result(db, user, key)


@router.get(
    "/businesses/{id}/catalog", response_model=schemas.OwnerCatalogResponse, tags=["catalog"]
)
def owner_catalog(id: UUID, db: DB, user: User, lang: Language | None = None):
    ledger.require_membership(db, id, user)
    rows = db.scalars(
        select(CatalogItem).where(CatalogItem.business_id == id).order_by(CatalogItem.id)
    )
    return schemas.OwnerCatalogResponse(
        id=id, catalog=[localized(row, schemas.CatalogResponse, lang) for row in rows]
    )


@router.get(
    "/businesses/{id}/customers",
    response_model=schemas.Page[schemas.CustomerResponse],
    tags=["customers"],
    description="Without ids: existing search and cursor pagination. With repeated query ids "
    "(ids=UUID&ids=UUID): 1-100 values before deduplication, first-occurrence order, "
    "only customers in the accessible business. Missing/foreign IDs are omitted equally. "
    "Explicit q, cursor or limit with ids returns 422. The complete result uses the same "
    "Page and server-calculated balances, with next_cursor=null; no default limit truncation.",
)
def get_customers(
    id: UUID,
    db: DB,
    user: User,
    request: Request,
    q: Annotated[str, Query(max_length=200)] = "",
    limit: Limit = 50,
    cursor: UUID | None = None,
    ids: Annotated[
        list[UUID] | None,
        Query(
            min_length=1,
            max_length=100,
            description="Repeat ids once per UUID (form/explode). Empty values or >100 entries "
            "return 422; duplicates count toward the limit and are returned once. "
            "Do not combine with q, cursor or limit, even their default/empty values.",
        ),
    ] = None,
):
    ledger.require_membership(db, id, user)
    if ids is not None and any(name in request.query_params for name in ("q", "cursor", "limit")):
        raise APIError(422, "VALIDATION_ERROR", "ids cannot be combined with q, cursor or limit")
    return ledger.customers(db, id, q, limit, cursor, ids=ids)


@router.post(
    "/businesses/{id}/customers",
    response_model=schemas.CustomerResponse,
    status_code=201,
    tags=["customers"],
    description="Optional Idempotency-Key scopes a durable creation to this user and business. "
    "Replay returns the original 201 snapshot; changed validated body returns 409. "
    "Without the key, each request creates a new customer (legacy behavior).",
)
def create_customer(
    id: UUID, payload: schemas.CustomerCreate, db: DB, user: User, key: OptionalKey = None
):
    ledger.require_membership(db, id, user)
    result = customers.create(db, id, user, payload, key)
    db.commit()
    return result


@router.patch(
    "/businesses/{id}/customers/{customer_id}",
    response_model=schemas.CustomerResponse,
    tags=["customers"],
    description="Update full editable customer fields with expected snapshot concurrency. "
    "Already-saved desired state returns success; otherwise a stale expected snapshot returns "
    "409 CUSTOMER_EDIT_CONFLICT. Customer identity and ledger references never change.",
)
def update_customer(
    id: UUID, customer_id: UUID, payload: schemas.CustomerUpdate, db: DB, user: User
):
    ledger.require_membership(db, id, user)
    result = customers.update(db, id, customer_id, payload)
    db.commit()
    return result


@router.get(
    "/businesses/{id}/customer-creation-result",
    response_model=schemas.CustomerCreationResult,
    tags=["customers"],
    description="Recover this user's committed customer creation using Idempotency-Key. "
    "not_observed does not rule out an in-flight or delayed request. No automatic expiry.",
)
def get_customer_creation_result(id: UUID, db: DB, user: User, key: Key):
    ledger.require_membership(db, id, user)
    return customers.result(db, id, user, key)


@router.post(
    "/businesses/{id}/operations", response_model=schemas.OperationResponse, tags=["ledger"]
)
def create_operation(id: UUID, payload: schemas.OperationCreate, db: DB, user: User, key: Key):
    ledger.require_membership(db, id, user)
    result = ledger.write_operation(db, id, user, key, payload)
    db.commit()  # No HTTP success until both journal + idempotency record are committed.
    return result


@router.post(
    "/businesses/{id}/operations/{operation_id}/reverse",
    response_model=schemas.OperationResponse,
    tags=["ledger"],
)
def reverse_operation(
    id: UUID, operation_id: UUID, payload: schemas.ReverseCreate, db: DB, user: User, key: Key
):
    ledger.require_membership(db, id, user)
    result = ledger.write_operation(db, id, user, key, payload, reverse_id=operation_id)
    db.commit()
    return result


@router.get(
    "/businesses/{id}/operations",
    response_model=schemas.Page[schemas.Operation] | schemas.Page[schemas.OpenSale],
    tags=["ledger"],
)
def get_operations(
    id: UUID,
    db: DB,
    user: User,
    date: Date | None = None,
    customer_id: UUID | None = None,
    outstanding_only: bool = False,
    limit: Limit = 50,
    cursor: UUID | None = None,
):
    ledger.require_membership(db, id, user)
    return ledger.history(db, id, date, customer_id, outstanding_only, limit, cursor)


@router.get("/businesses/{id}/summary", response_model=schemas.SummaryResponse, tags=["ledger"])
def get_summary(id: UUID, db: DB, user: User, date: Date | None = None):
    ledger.require_membership(db, id, user)
    return ledger.summary(db, id, date or datetime.now(ledger.LOCAL_TZ).date())


@router.get("/businesses/{id}/analytics", response_model=AnalyticsResponse, tags=["analytics"])
def get_analytics(
    id: UUID, db: DB, user: User, response: Response, days: Annotated[int, Query(enum=[7, 30])] = 7
):
    if days not in (7, 30):
        raise APIError(422, "VALIDATION_ERROR", "days must be 7 or 30")
    ledger.require_membership(db, id, user)
    response.headers["Cache-Control"] = "no-store"
    return analytics.read(db, id, days)
