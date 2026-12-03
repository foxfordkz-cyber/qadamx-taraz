from uuid import UUID

from fastapi import APIRouter, Request, Response
from starlette.concurrency import run_in_threadpool

from app import schemas
from app.chat_schemas import ChatRequest, ChatResponse
from app.errors import APIError
from app.routers import DB, User
from app.services import chat
from app.services.drafts import authorize_then_release

router = APIRouter(prefix="/api/v1")


@router.post(
    "/businesses/{id}/chat",
    response_model=ChatResponse,
    tags=["assistant"],
    responses={status: {"model": schemas.ErrorResponse} for status in (404, 422, 429)},
    description="One chat for any question: this business's data (server facts only), site "
    "help, Qadam documents, the attached text files and general knowledge. The model picks "
    "the mode; the server labels sources and replaces any shop number that is not one of the "
    "facts with its own summary (ai=false, notice=numbers_replaced). No ledger writes, nothing "
    "is stored: the browser sends earlier turns in history. When Gemini is down the answer is "
    "the server summary, a help passage or mode=unavailable (still 200). Limits: "
    "429 CHAT_RATE (per minute) and 429 CHAT_LIMIT (per day). Disabled: 404 ASSISTANT_DISABLED.",
)
async def ask_chat(
    id: UUID, payload: ChatRequest, request: Request, response: Response, db: DB, user: User
):
    service: chat.Chat = request.app.state.chat
    if not service.enabled:
        raise APIError(404, "ASSISTANT_DISABLED", "Assistant is not enabled")
    language = chat.detect_language(payload.message, payload.locale)
    catalog, facts7, as_of, shop = await run_in_threadpool(chat.collect, db, id, user, language)
    result = await service.answer(user, payload, catalog, facts7, as_of, shop)
    # Membership may have been revoked while the model was answering.
    await run_in_threadpool(authorize_then_release, db, id, user)
    response.headers["Cache-Control"] = "no-store"
    return result
