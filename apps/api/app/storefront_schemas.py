import unicodedata
from typing import Annotated
from uuid import UUID

from pydantic import Field, field_validator

from app.schemas import CatalogResponse, Contract, NonnegativeMoney


def _printable(value: str) -> str:
    if any(unicodedata.category(character) in {"Cc", "Cs"} for character in value):
        raise ValueError("Control characters and unpaired surrogates are not allowed")
    return value


class StorefrontUpdate(Contract):
    """The owner chooses a venue and whether the shop is listed on the public site."""

    venue_id: UUID
    published: bool
    description: Annotated[str, Field(max_length=500)] = ""

    @field_validator("description")
    @classmethod
    def printable_text(cls, value: str):
        return _printable(value.strip())


class StorefrontResponse(Contract):
    business_id: UUID
    published: bool
    venue_id: UUID | None
    slug: str = Field(description="Public slug once the shop was published; private-… before")
    public_path: str | None = Field(
        default=None, description="/shops/{slug} while published, otherwise null"
    )
    description: str


class CatalogItemWrite(Contract):
    """Create or replace one item of this business's catalog; the client chooses the id."""

    name: Annotated[str, Field(min_length=1, max_length=200)]
    price_minor: NonnegativeMoney | None = Field(
        default=None, description="Price in tiyn, KZT. null means 'ask the seller'"
    )
    available: bool = True

    @field_validator("name")
    @classmethod
    def printable_text(cls, value: str):
        value = _printable(value.strip())
        if not value:
            raise ValueError("Name is required")
        return value


class CatalogItemResponse(CatalogResponse):
    pass
