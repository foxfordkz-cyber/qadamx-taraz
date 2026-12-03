from typing import Annotated, Literal
from uuid import UUID

from pydantic import AwareDatetime, Field

from app.schemas import Contract

ChatMode = Literal["shop", "help", "docs", "files", "general", "refusal", "unknown", "unavailable"]
SourceKind = Literal["shop", "help", "document", "file", "general"]
ChatActionKind = Literal[
    "open_debts",
    "new_sale",
    "open_history",
    "open_analytics",
    "open_customers",
    "open_risk",
    "open_research",
]


class ChatTurn(Contract):
    role: Literal["user", "assistant"]
    text: Annotated[str, Field(min_length=1, max_length=2000)]


class ChatFile(Contract):
    """Plain text read in the browser from a .txt/.md/.csv file. Not stored on the server."""

    name: Annotated[str, Field(min_length=1, max_length=255)]
    text: Annotated[str, Field(min_length=1, max_length=32768)]


class ChatRequest(Contract):
    message: Annotated[str, Field(min_length=1, max_length=1000)]
    locale: Literal["ru", "kk"] = Field(
        default="ru", description="Interface language; the answer follows the message language"
    )
    history: Annotated[list[ChatTurn], Field(max_length=12)] = Field(
        default_factory=list,
        description="Earlier turns of this conversation, oldest first. Kept by the browser only",
    )
    files: Annotated[list[ChatFile], Field(max_length=3)] = Field(default_factory=list)


class ChatFact(Contract):
    """A server-calculated value of this business. The model may quote it, never produce it."""

    id: Annotated[str, Field(max_length=40)]
    label: Annotated[str, Field(max_length=200)]
    value_minor: int | None = None
    count: Annotated[int, Field(ge=0)] | None = None
    percent: float | None = None
    customer_id: UUID | None = Field(
        default=None, description="Only for debtor_N facts: this business's customer"
    )


class ChatSource(Contract):
    kind: SourceKind
    title: Annotated[str, Field(max_length=200)]
    excerpt: Annotated[str, Field(max_length=400)] | None = None
    link: Annotated[str, Field(max_length=200)] | None = Field(
        default=None, description="App route such as /seller/debts; never an external URL"
    )


class ChatAction(Contract):
    kind: ChatActionKind


class ChatResponse(Contract):
    answer: Annotated[str, Field(min_length=1, max_length=4000)]
    language: Literal["ru", "kk"]
    mode: ChatMode
    ai: bool = Field(description="true when the model wrote this text; false for server text")
    sources: Annotated[list[ChatSource], Field(max_length=8)]
    facts: Annotated[list[ChatFact], Field(max_length=12)]
    actions: Annotated[list[ChatAction], Field(max_length=3)]
    notice: (
        Literal["numbers_replaced", "ai_unavailable", "ai_blocked", "general_unverified"] | None
    ) = None
    model: Annotated[str, Field(max_length=80)] | None = None
    remaining: Annotated[int, Field(ge=0)]
    as_of: AwareDatetime
    timezone: Literal["Asia/Almaty"] = "Asia/Almaty"
    currency: Literal["KZT"] = "KZT"
