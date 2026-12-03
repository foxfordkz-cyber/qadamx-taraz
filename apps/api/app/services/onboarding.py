"""Self-service onboarding: a signed-in seller gets exactly one own business.

The caller's identity comes only from the verified JWT (never from the body), the
membership is created for that user alone, and a per-user advisory lock makes
concurrent or repeated calls return the same business instead of creating more.
"""

import re
import unicodedata
from uuid import uuid4

from sqlalchemy import select, text
from sqlalchemy.dialects.postgresql import insert

from app.models import Business, Membership, Venue

VENUE_SLUG = "independent-sellers"
_TRANSLIT = str.maketrans(
    {
        "ә": "a", "ғ": "g", "қ": "k", "ң": "n", "ө": "o", "ұ": "u", "ү": "u", "һ": "h", "і": "i",
        "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh",
        "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o",
        "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "c",
        "ч": "ch", "ш": "sh", "щ": "sch", "ы": "y", "э": "e", "ю": "yu", "я": "ya",
    }
)  # fmt: skip


def make_slug(name):
    text_ = unicodedata.normalize("NFKC", name).lower().translate(_TRANSLIT)
    text_ = re.sub(r"[^a-z0-9]+", "-", text_).strip("-")[:60].strip("-")
    return f"{text_ or 'shop'}-{uuid4().hex[:8]}"


def ensure_venue(db):
    """Dedicated, non-demo venue for self-registered shops; hidden from the 3D showcase."""
    db.execute(
        insert(Venue)
        .values(
            id=uuid4(),
            slug=VENUE_SLUG,
            name="Independent sellers",
            address_label="Тараз",
            geometry_status="none",
            is_demo=False,
            name_i18n={"ru": "Независимые продавцы", "kk": "Тәуелсіз сатушылар"},
            address_label_i18n={"ru": "Тараз", "kk": "Тараз"},
        )
        .on_conflict_do_nothing(index_elements=["slug"])
    )
    return db.scalar(select(Venue).where(Venue.slug == VENUE_SLUG))


def create_own_business(db, user, name, category):
    """Return (business, created). Idempotent per user."""
    db.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
        dict(key=f"qadam-onboarding:{user}"),
    )
    existing = db.scalar(
        select(Business)
        .join(Membership, Membership.business_id == Business.id)
        .where(Membership.user_id == user, Membership.role == "owner", Business.is_demo.is_(False))
        .order_by(Business.id)
        .limit(1)
    )
    if existing:
        return existing, False
    venue = ensure_venue(db)
    business = Business(
        id=uuid4(),
        venue_id=venue.id,
        slug=make_slug(name),
        name=name,
        category=category,
        description="",
        is_demo=False,
    )
    db.add(business)
    db.flush()
    db.add(Membership(user_id=user, business_id=business.id, role="owner"))
    return business, True
