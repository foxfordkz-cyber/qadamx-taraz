"""Universal chat: Gemini is mocked (no live calls). Live behaviour is checked separately."""

import json
import uuid
from datetime import UTC, datetime
from types import SimpleNamespace

import httpx
import pytest
from pydantic import SecretStr
from sqlalchemy import func, select

from app.assistant_schemas import AssistantFact
from app.chat_schemas import ChatRequest
from app.errors import APIError
from app.services import chat, lab_llm
from app.services.chat import Chat, build_catalog
from app.services.lab_llm import LabLLM

DEBTOR = uuid.uuid4()
REAL_CLIENT = httpx.AsyncClient


def settings(**changes):
    values = dict(
        ai_api_key=SecretStr("unit-only"),
        ai_model="gemini-3.5-flash-lite",
        lab_daily_limit=5,
        assistant_enabled=True,
        chat_daily_limit=10,
        chat_per_minute=8,
    )
    return SimpleNamespace(**{**values, **changes})


def facts(locale="ru"):
    def metric(key, value_minor=None, count=None):
        return AssistantFact(key=key, label=key, value_minor=value_minor, count=count)

    base = [
        metric("sales", 420000),
        metric("sales_previous", 300000),
        metric("sales_change", 120000),
        metric("receipts", 220000),
        metric("outstanding", 200000),
        metric("debtors", count=1),
        metric("sales_count", count=2),
        metric("average_ticket", 210000),
        metric("today_sales", 420000),
        metric("today_receipts", 220000),
        AssistantFact(key="debtor", label="Айгерим", value_minor=200000, customer_id=DEBTOR),
    ]
    return base, base


def gemini_reply(payload, status="STOP"):
    return {
        "candidates": [
            {"finishReason": status, "content": {"parts": [{"text": json.dumps(payload)}]}}
        ]
    }


def answer(**changes):
    value = dict(
        language="ru", mode="general", answer="Ответ.", fact_ids=[], passage_ids=[], actions=[]
    )
    return {**value, **changes}


def mock(monkeypatch, handler):
    monkeypatch.setattr(lab_llm, "BACKOFF", 0)
    monkeypatch.setattr(
        lab_llm.httpx,
        "AsyncClient",
        lambda **kw: REAL_CLIENT(transport=httpx.MockTransport(handler), **kw),
    )


async def ask(service, message, *, locale="ru", history=(), files=(), user="u1"):
    payload = ChatRequest(
        message=message,
        locale=locale,
        history=[{"role": r, "text": t} for r, t in history],
        files=[{"name": n, "text": t} for n, t in files],
    )
    seven, thirty = facts()
    catalog = build_catalog(seven, thirty, chat.detect_language(message, locale) == "kk")
    return await service.answer(user, payload, catalog, seven, datetime.now(UTC), "Ақ дүкен")


def service(**changes):
    config = settings(**changes)
    return Chat(config, LabLLM(config))


@pytest.mark.anyio
async def test_shop_answer_quotes_server_facts_and_labels_the_source(monkeypatch):
    sent = []

    def handler(request):
        sent.append(json.loads(request.content))
        return httpx.Response(
            200,
            json=gemini_reply(
                answer(
                    mode="shop",
                    answer="За 7 дней продажи 4 200 ₸, получено 2 200 ₸, долг 2 000 ₸.",
                    fact_ids=["sales_7d", "receipts_7d", "outstanding", "made_up"],
                    actions=["open_debts", "delete_everything"],
                )
            ),
        )

    mock(monkeypatch, handler)
    reply = await ask(service(), "Сколько я продал за неделю?")
    assert reply.ai and reply.mode == "shop" and reply.notice is None
    assert [f.id for f in reply.facts] == ["sales_7d", "receipts_7d", "outstanding"]
    assert [f.value_minor for f in reply.facts] == [420000, 220000, 200000]
    assert reply.sources[0].kind == "shop"
    assert [a.kind for a in reply.actions] == ["open_debts"]
    context = json.loads(sent[0]["contents"][-1]["parts"][0]["text"])
    assert {"id": "outstanding", "label": "Общий долг клиентов сейчас", "value": "2 000 ₸"} in (
        context["shop_facts"]
    )
    assert "tools" not in sent[0]


@pytest.mark.anyio
async def test_invented_shop_number_is_replaced_by_the_server_summary(monkeypatch):
    mock(
        monkeypatch,
        lambda request: httpx.Response(
            200,
            json=gemini_reply(
                answer(mode="shop", answer="Вы продали на 99 000 ₸.", fact_ids=["sales_7d"])
            ),
        ),
    )
    reply = await ask(service(), "Сколько я продал за неделю?")
    assert reply.ai is False and reply.notice == "numbers_replaced" and reply.mode == "shop"
    assert "99" not in reply.answer and "4 200 ₸" in reply.answer
    # Even when the model calls it "general", a shop question gets the same check.
    mock(
        monkeypatch,
        lambda request: httpx.Response(
            200, json=gemini_reply(answer(mode="general", answer="Около 50 000 тенге."))
        ),
    )
    reply = await ask(service(), "Сколько мне должны клиенты?")
    assert reply.notice == "numbers_replaced" and "50 000" not in reply.answer


@pytest.mark.anyio
async def test_general_question_is_answered_and_labelled_general(monkeypatch):
    text = "В Казахстане 17 областей, столица — Астана. Данные могут устареть."
    mock(
        monkeypatch,
        lambda request: httpx.Response(200, json=gemini_reply(answer(answer=text))),
    )
    reply = await ask(service(), "в казахстане что есть")
    assert reply.ai and reply.answer == text and reply.mode == "general"
    assert [s.kind for s in reply.sources] == ["general"]
    assert reply.model == "gemini-3.5-flash-lite"


@pytest.mark.anyio
async def test_help_and_file_passages_are_cited_by_id_only(monkeypatch):
    sent = []

    def handler(request):
        body = json.loads(request.content)
        sent.append(body)
        context = json.loads(body["contents"][-1]["parts"][0]["text"])
        # The model is told which files are attached, so "this list" means the file.
        assert context["attached_files"] == ["кесте.txt"]
        assert "осы тізім" in body["systemInstruction"]["parts"][0]["text"]
        ids = [p["id"] for p in context["passages"]]
        kinds = {p["id"]: p["kind"] for p in context["passages"]}
        file_id = next(i for i in ids if kinds[i] == "file")
        return httpx.Response(
            200,
            json=gemini_reply(
                answer(
                    mode="files",
                    language="kk",
                    answer="Сабақ сағат 10-да.",
                    passage_ids=[file_id, "P99"],
                )
            ),
        )

    mock(monkeypatch, handler)
    reply = await ask(
        service(), "Сабақ қашан басталады?", files=[("кесте.txt", "Сабақ сағат 10-да басталады.")]
    )
    assert reply.language == "kk" and reply.mode == "files"
    assert [(s.kind, s.title) for s in reply.sources] == [("file", "кесте.txt · §1")]
    assert reply.notice is None


@pytest.mark.anyio
async def test_history_is_sent_as_alternating_turns(monkeypatch):
    sent = []

    def handler(request):
        sent.append(json.loads(request.content))
        return httpx.Response(200, json=gemini_reply(answer(answer="Да.")))

    mock(monkeypatch, handler)
    await ask(
        service(),
        "А столица?",
        history=[("user", "Расскажи о Казахстане"), ("assistant", "Это страна в Азии.")],
    )
    roles = [c["role"] for c in sent[0]["contents"]]
    assert roles == ["user", "model", "user"]
    assert sent[0]["contents"][0]["parts"][0]["text"] == "Расскажи о Казахстане"


@pytest.mark.anyio
async def test_outage_gives_server_text_never_an_invented_answer(monkeypatch):
    mock(monkeypatch, lambda request: httpx.Response(503))
    shop = await ask(service(), "Кто мне должен больше всего?")
    assert shop.ai is False and shop.notice == "ai_unavailable" and "Айгерим" in shop.answer
    other = await ask(service(), "Расскажи анекдот")
    assert other.mode == "unavailable" and other.notice == "ai_unavailable"
    howto = await ask(service(), "Как принять оплату долга?")
    assert howto.mode == "help" and howto.sources[0].link == "/seller/debts"


@pytest.mark.anyio
async def test_provider_safety_block_becomes_a_polite_refusal(monkeypatch):
    mock(
        monkeypatch,
        lambda request: httpx.Response(200, json=gemini_reply(answer(), status="SAFETY")),
    )
    reply = await ask(service(), "Как взломать чужой аккаунт?")
    assert reply.mode == "refusal" and reply.notice == "ai_blocked" and reply.sources == []


@pytest.mark.anyio
async def test_rate_and_daily_limits(monkeypatch):
    mock(monkeypatch, lambda request: httpx.Response(200, json=gemini_reply(answer())))
    fast = service(chat_per_minute=2)
    await ask(fast, "Привет")
    await ask(fast, "Привет")
    with pytest.raises(APIError) as caught:
        await ask(fast, "Привет")
    assert (caught.value.status, caught.value.code) == (429, "CHAT_RATE")
    daily = service(chat_daily_limit=1)
    first = await ask(daily, "Привет")
    assert first.remaining == 0
    with pytest.raises(APIError) as caught:
        await ask(daily, "Привет")
    assert caught.value.code == "CHAT_LIMIT"
    assert (await ask(daily, "Привет", user="u2")).remaining == 0


def test_language_and_number_rules():
    assert chat.detect_language("бүгін қанша саттым", "ru") == "kk"
    assert chat.detect_language("в казахстане что есть", "kk") == "ru"
    # Kazakh names inside a Russian sentence keep it Russian; Kazakh sentences stay Kazakh.
    assert chat.detect_language("Напиши вежливое напоминание Айгүл о долге", "kk") == "ru"
    assert chat.detect_language("Сколько мне должен Әсет?", "kk") == "ru"
    assert chat.detect_language("Айгүлге қарыз туралы сыпайы ескерту жазып бер", "ru") == "kk"
    assert chat.detect_language("Маған кім қарыз?", "ru") == "kk"
    assert chat.detect_language("Qadam жобасын кім жасады?", "ru") == "kk"
    assert chat.detect_language("GRU мен LSTM-нің айырмашылығы қандай?", "ru") == "kk"
    assert chat.detect_language("Итог дня-ны WhatsApp-қа қалай жіберемін?", "ru") == "kk"
    assert chat.detect_language("Продажи сегодня", "kk") == "ru"
    assert chat.detect_language("hello", "kk") == "kk"
    assert chat.looks_shop("Сколько я продал за неделю?")
    assert not chat.looks_shop("Что такое маржа?")
    allowed = {"4200", "7"}
    assert chat.unsupported_numbers("4 200 ₸ за 7 дней, 3 шага", allowed) == []
    assert chat.unsupported_numbers("долг 5 ₸ и 1 406,25 тенге", allowed) == ["5", "1406.25"]


@pytest.mark.postgres
def test_chat_route_checks_membership_and_never_writes(ledger_api, monkeypatch):
    from app.models import Operation

    api = ledger_api
    path = f"/api/v1/businesses/{api['business']}/chat"
    config = settings()
    api["app"].state.chat = Chat(config, LabLLM(config))
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(
            200, json=gemini_reply(answer(mode="help", answer="Откройте «Продажа»."))
        )

    mock(monkeypatch, handler)
    body = {"message": "Как записать продажу?", "locale": "ru"}
    assert api["client"].post(path, json=body).status_code == 401
    assert api["client"].post(path, json=body, headers=api["b"]).status_code == 404
    assert calls == []  # A foreign business never reaches the model.
    with api["engine"].connect() as connection:
        before = connection.scalar(select(func.count()).select_from(Operation))
    reply = api["client"].post(path, json=body, headers=api["a"])
    assert reply.status_code == 200, reply.text
    data = reply.json()
    assert data["ai"] is True and data["currency"] == "KZT"
    assert reply.headers["cache-control"] == "no-store"
    with api["engine"].connect() as connection:
        assert connection.scalar(select(func.count()).select_from(Operation)) == before
    too_long = {"message": "x" * 1001}
    assert api["client"].post(path, json=too_long, headers=api["a"]).status_code == 422


PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


@pytest.mark.anyio
async def test_photo_text_sends_the_image_once_and_returns_editable_text(monkeypatch):
    bodies = []

    def handler(request):
        bodies.append(json.loads(request.content))
        return httpx.Response(
            200, json=gemini_reply({"text": " Айгерим мука 4200, отдала 2200 ", "kind": "notebook"})
        )

    mock(monkeypatch, handler)
    text, kind = await LabLLM(settings()).read_photo("u", PNG, "image/png")
    assert (text, kind) == ("Айгерим мука 4200, отдала 2200", "notebook")
    inline = bodies[0]["contents"][0]["parts"][1]["inlineData"]
    assert inline["mimeType"] == "image/png" and "tools" not in bodies[0]


@pytest.mark.postgres
def test_photo_route_checks_membership_and_file_type(ledger_api, monkeypatch):
    api = ledger_api
    path = f"/api/v1/businesses/{api['business']}/lab/photo-text"
    api["app"].state.lab = LabLLM(settings())
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(200, json=gemini_reply({"text": "мука 4200", "kind": "receipt"}))

    mock(monkeypatch, handler)
    files = {"photo": ("r.png", PNG, "image/png")}
    assert api["client"].post(path, files=files).status_code == 401
    assert api["client"].post(path, files=files, headers=api["b"]).status_code == 404
    bad = api["client"].post(
        path, files={"photo": ("r.txt", b"hello", "image/png")}, headers=api["a"]
    )
    assert bad.status_code == 415 and calls == []
    reply = api["client"].post(path, files=files, headers=api["a"])
    assert reply.status_code == 200
    assert reply.json() == {
        "text": "мука 4200",
        "kind": "receipt",
        "source": "gemini",
        "external_requests": 1,
    }
