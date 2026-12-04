import json
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Query, Request, Response
from starlette.concurrency import run_in_threadpool

from app import schemas
from app.errors import APIError
from app.routers import DB, User
from app.services import today
from app.services.drafts import authorize_then_release
from app.services.strict_json import strict_json_object
from app.today_schemas import TodayPolish, TodayResponse

router = APIRouter(prefix="/api/v1/businesses/{id}/today", tags=["today"])
NOT_FOUND = {404: {"model": schemas.ErrorResponse}}


def response(id, locale, items, now, *, ai=False, model=None):
    return TodayResponse(business_id=id, locale=locale, as_of=now, items=items, ai=ai, model=model)


@router.get(
    "",
    response_model=TodayResponse,
    responses=NOT_FOUND,
    description="Up to three actions for today, chosen by fixed rules from this business's "
    "server facts (old debt, who to remind, day summary). No AI, no limits, no writes.",
)
async def today_list(
    id: UUID, db: DB, user: User, resp: Response, locale: Literal["ru", "kk"] = Query("ru")
):
    items, now = await run_in_threadpool(today.collect, db, id, user, locale)
    resp.headers["Cache-Control"] = "private, no-store"
    return response(id, locale, items, now)


@router.post(
    "/polish",
    response_model=TodayResponse,
    responses=NOT_FOUND,
    description="The same list, with the reasons reworded by Gemini only when every number and "
    "customer name is unchanged; otherwise (or without Gemini) the rule text with ai=false.",
)
async def today_polish(
    id: UUID, request: Request, payload: TodayPolish, db: DB, user: User, resp: Response
):
    items, now = await run_in_threadpool(today.collect, db, id, user, payload.locale)
    resp.headers["Cache-Control"] = "private, no-store"
    lab = request.app.state.lab
    if not items or not lab.available:
        return response(id, payload.locale, items, now)
    try:
        raw = await lab.ask(
            user,
            system=today.POLISH_SYSTEM,
            user=json.dumps(
                {"ui_locale": payload.locale, "reasons": [i["reason"] for i in items]},
                ensure_ascii=False,
            ),
            schema=today.POLISH_SCHEMA,
            max_tokens=700,
        )
        data = strict_json_object(raw)
    except (APIError, ValueError):
        return response(id, payload.locale, items, now)
    await run_in_threadpool(authorize_then_release, db, id, user)
    reasons = today.checked_reasons(items, data.get("reasons"))
    if reasons is None:
        return response(id, payload.locale, items, now)
    worded = [{**i, "reason": r} for i, r in zip(items, reasons, strict=True)]
    return response(id, payload.locale, worded, now, ai=True, model=lab.model)
