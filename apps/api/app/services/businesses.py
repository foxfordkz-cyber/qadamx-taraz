"""Private owner onboarding; provisioning never publishes a storefront."""

import hashlib
import json
from uuid import UUID, uuid4

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app import schemas
from app.errors import APIError
from app.models import Business, BusinessCreationRequest, Membership
from app.services.ledger import require_membership

MAX_OWNED_BUSINESSES = 20


def receipt(db: Session, user: UUID, key: str):
    return db.get(BusinessCreationRequest, (user, key))


def create(db: Session, user: UUID, key: str, payload: schemas.BusinessCreate):
    request_hash = hashlib.sha256(
        json.dumps(
            payload.model_dump(), sort_keys=True, separators=(",", ":"), ensure_ascii=False
        ).encode()
    ).hexdigest()
    # Serialize all onboarding requests for this user across workers. This protects both
    # same-key retries and the owner limit; hash collisions only serialize extra requests.
    scope = f"business.create.v1:{user}".encode()
    lock_id = int.from_bytes(hashlib.sha256(scope).digest()[:8], "big", signed=True)
    db.execute(text("SELECT pg_advisory_xact_lock(:lock_id)"), {"lock_id": lock_id})
    previous = receipt(db, user, key)
    if previous is not None:
        require_membership(db, previous.business_id, user)
        if previous.request_hash != request_hash:
            raise APIError(409, "IDEMPOTENCY_CONFLICT", "Key was used for another business request")
        return schemas.BusinessMembership.model_validate(previous.response_json)

    count = db.scalar(
        select(func.count())
        .select_from(Membership)
        .where(Membership.user_id == user, Membership.role == "owner")
    )
    if count >= MAX_OWNED_BUSINESSES:
        raise APIError(429, "BUSINESS_LIMIT", "Owner business limit reached")
    business_id = uuid4()
    row = Business(
        id=business_id,
        venue_id=None,
        slug=f"private-{business_id.hex}",
        name=payload.name,
        category=payload.category,
        description="",
        is_demo=False,
        is_public=False,
    )
    db.add(row)
    db.flush()
    db.add(Membership(user_id=user, business_id=business_id, role="owner"))
    db.flush()
    result = schemas.BusinessMembership.model_validate(row)
    db.add(
        BusinessCreationRequest(
            created_by=user,
            key=key,
            request_hash=request_hash,
            business_id=business_id,
            response_json=result.model_dump(mode="json"),
        )
    )
    db.flush()
    return result


def result(db: Session, user: UUID, key: str):
    previous = receipt(db, user, key)
    if previous is None:
        return schemas.BusinessCreationNotObserved(status="not_observed", business=None)
    # A durable receipt must not restore subsequently revoked access.
    require_membership(db, previous.business_id, user)
    return schemas.BusinessCreationCompleted(
        status="completed",
        business=schemas.BusinessMembership.model_validate(previous.response_json),
    )
