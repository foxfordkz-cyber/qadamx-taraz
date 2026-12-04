from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field

from app.schemas import Contract

TodayKind = Literal["old_debt", "remind", "day_summary"]
TodayButton = Literal["open_debt", "copy_reminder", "open_summary"]


class TodayItem(Contract):
    id: str
    kind: TodayKind
    customer_id: UUID | None = None
    title: Annotated[str, Field(max_length=240)]
    reason: Annotated[str, Field(max_length=400)]
    button: TodayButton
    button_label: Annotated[str, Field(max_length=60)]
    link: str
    amount_minor: int | None = None
    days: int | None = None
    text: Annotated[str, Field(max_length=800)] | None = None


class TodayResponse(Contract):
    business_id: UUID
    locale: Literal["ru", "kk"]
    as_of: AwareDatetime
    items: list[TodayItem] = Field(max_length=3)
    # True only when Gemini reworded the reasons and every number and name was checked.
    ai: bool = False
    model: str | None = None


class TodayPolish(Contract):
    locale: Literal["ru", "kk"]
