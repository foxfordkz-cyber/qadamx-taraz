"""Opt-in real, free, loopback inference. Never imported by production entrypoint.

Uses existing extraction grounding and read-only fact-binding validation. No
ledger/session/DB access, tool calls, remote fallback or automatic model download.
"""

import asyncio
import json
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import httpx

from app.assistant_schemas import AssistantAction
from app.errors import APIError
from app.services import assistant as assistant_service
from app.services.ai import SYSTEM_PROMPT, Extraction
from app.services.assistant_structured import INSTRUCTIONS, OUTPUT_SCHEMA
from app.services.extraction_grounding import SCALES, SMALL, money_from_quote
from app.services.strict_json import strict_json_object

OLLAMA = "http://127.0.0.1:11435"
MODEL = "qwen3:0.6b"

WORD_AMOUNT = sorted({*SMALL, *SCALES, "жүз", "жарым"}, key=len, reverse=True)
WORD_AMOUNT_RE = "(?:" + "|".join(map(re.escape, WORD_AMOUNT)) + ")"
DIGIT_AMOUNT_RE = r"\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?"
AMOUNT_RE = rf"(?:{DIGIT_AMOUNT_RE}|{WORD_AMOUNT_RE}(?:\s+{WORD_AMOUNT_RE}){{0,4}})"
NAME_RE = r"[^\W\d_]{2,40}(?:[-'][^\W\d_]{1,40})?"

SALE_WORDS = re.compile(
    r"\b(?:саттым|сатты|сатылды|бердім|берді|продал[аи]?|продажа|взял[аи]?)\b",
    re.I,
)
REPAYMENT_WORDS = re.compile(
    r"\b(?:қайтарды|қайтардым|өтеді|өтедім|погасил[аи]?|вернул[аи]?|доплатил[аи]?)\b",
    re.I,
)
PAYMENT_VERB = (
    r"(?:төледі|төледім|оплатил[аи]?|заплатил[аи]?|получил[аи]?|"
    r"внес[л]?[аи]?|берді|бердім)"
)


def _nfc(text):
    return unicodedata.normalize("NFC", text).strip()


def _amount(quote):
    return money_from_quote(quote)


def _find_customer(text):
    # Kazakh dative endings identify a spoken customer without guessing an ID.
    for match in re.finditer(rf"\b(?P<name>{NAME_RE}?)(?:ға|ге|қа|ке)\b", text, re.I):
        name = match.group("name")
        if name.casefold() not in {"тең", "тен", "қарыз", "сату", "төлеу"}:
            return name
    patterns = (
        rf"\b(?P<name>{NAME_RE})\s+(?:взял[аи]?)\b",
        rf"\b(?:продал[аи]?|дал[аи]?)\s+(?P<name>{NAME_RE})\b",
    )
    for pattern in patterns:
        match = re.search(pattern, text, re.I)
        if match:
            return match.group("name")
    return None


def _find_payment(text):
    # An amount following a negated payment is not evidence of receipt.
    if re.search(
        r"\bне\s+(?:получил[аи]?|оплатил[аи]?|заплатил[аи]?)\b|"
        r"\b(?:төлемеді|алмадым)\b",
        text,
        re.I,
    ):
        return None, None
    patterns = (
        rf"(?P<evidence>(?P<amount>{AMOUNT_RE})(?:\s+(?:теңге|тенге|тг|₸))?\s+{PAYMENT_VERB})",
        rf"(?P<evidence>{PAYMENT_VERB}\s+(?P<amount>{AMOUNT_RE})(?:\s+(?:теңге|тенге|тг|₸))?)",
    )
    for pattern in patterns:
        match = re.search(pattern, text, re.I)
        if match and _amount(match.group("amount")) is not None:
            return _amount(match.group("amount")), match.group("evidence")
    if re.search(
        r"\b(?:оплатил[аи]?|заплатил[аи]?|төледі|төленді)\s+(?:сразу\s+)?"
        r"(?:полностью|все|толықтай|толығымен|түгел)\b|"
        r"\b(?:полностью|все|толықтай|толығымен|түгел)\s+"
        r"(?:оплатил[аи]?|заплатил[аи]?|төледі|төленді)\b",
        text,
        re.I,
    ):
        match = re.search(
            r"(?:оплатил[аи]?|заплатил[аи]?|төледі|төленді|полностью|все|"
            r"толықтай|толығымен|түгел)(?:\s+(?:сразу|полностью|все|толықтай|"
            r"толығымен|түгел|оплатил[аи]?|заплатил[аи]?|төледі|төленді)){0,2}",
            text,
            re.I,
        )
        return "full", match.group(0)
    if re.search(
        r"\b(?:все|полностью)\s+в\s+долг\b|\b(?:бәрі|толығымен)\s+қарызға\b|"
        r"\b(?:ничего\s+не\s+(?:оплатил[аи]?|заплатил[аи]?)|ештеңе\s+төлемеді)\b",
        text,
        re.I,
    ):
        match = re.search(
            r"(?:все|полностью)\s+в\s+долг|(?:бәрі|толығымен)\s+қарызға|"
            r"ничего\s+не\s+(?:оплатил[аи]?|заплатил[аи]?)|ештеңе\s+төлемеді",
            text,
            re.I,
        )
        return 0, match.group(0)
    return None, None


def _find_total(text, payment_evidence):
    spans = []
    if payment_evidence:
        spans = [(m.start(), m.end()) for m in re.finditer(re.escape(payment_evidence), text)]
    patterns = (
        rf"\b(?:на|за)\s+(?P<amount>{AMOUNT_RE})",
        rf"(?P<amount>{AMOUNT_RE})(?=\s*(?:теңге(?:ге)?|тенге|тг|₸|-\s*(?:ға|ге|қа|ке))\b)",
        rf"\b(?:продажа|сатылым)\s+(?P<amount>{AMOUNT_RE})",
    )
    for pattern in patterns:
        for match in re.finditer(pattern, text, re.I):
            if any(start <= match.start("amount") < end for start, end in spans):
                continue
            quote = match.group("amount")
            if _amount(quote) is not None:
                return _amount(quote), quote
    # Conservative fallback: exactly two amounts means the non-payment amount is total.
    candidates = []
    for match in re.finditer(AMOUNT_RE, text, re.I):
        if any(start <= match.start() < end for start, end in spans):
            continue
        value = _amount(match.group(0))
        if value is not None:
            candidates.append((value, match.group(0)))
    return candidates[0] if len(candidates) == 1 else (None, None)


def _description(text):
    match = re.search(
        r"\b(тауар(?:лар)?|товар(?:ы|ов)?|платье|киім|одежд[ау]|азық-түлік|продукт(?:ы|ов)?)\b",
        text,
        re.I,
    )
    return match.group(1) if match else None


def parse_financial_command(text):
    """Conservative local RU/KK parser for one proposed transaction.

    This is intentionally described as rules, not an ML model. It never queries a
    database, chooses an ID or writes money; the normal draft and confirmation
    boundaries remain authoritative.
    """

    text = _nfc(text)
    sale = bool(SALE_WORDS.search(text))
    repayment = bool(REPAYMENT_WORDS.search(text))
    if re.search(r"\bне\s+(?:продал[аи]?|взял[аи]?|вернул[аи]?|погасил[аи]?)\b", text, re.I):
        sale = repayment = False
    customer = _find_customer(text)
    if repayment and customer is None:
        named_repayment = re.match(rf"\s*(?P<name>{NAME_RE})\s+(?={AMOUNT_RE}\b)", text, re.I)
        if named_repayment:
            customer = named_repayment.group("name")
    description = _description(text)
    uncertain = []
    if sale == repayment:  # neither or two transaction kinds
        return Extraction(
            transcript=text,
            kind="unknown",
            customer_query=customer,
            description=description,
            total_minor=None,
            received_minor=None,
            amount_minor=None,
            payment_status="unknown",
            total_evidence=None,
            payment_evidence=None,
            amount_evidence=None,
            uncertain_fields=["kind"],
        )
    if repayment:
        amounts = [
            (match.group(0), _amount(match.group(0)))
            for match in re.finditer(AMOUNT_RE, text, re.I)
            if _amount(match.group(0)) is not None
        ]
        amount_quote, amount = amounts[0] if len(amounts) == 1 else (None, None)
        if amount is None:
            uncertain.append("amount_minor")
        if customer is None:
            uncertain.append("customer_query")
        if description is None:
            uncertain.append("description")
        return Extraction(
            transcript=text,
            kind="repayment",
            customer_query=customer,
            description=description,
            total_minor=None,
            received_minor=None,
            amount_minor=amount,
            payment_status="unknown",
            total_evidence=None,
            payment_evidence=None,
            amount_evidence=amount_quote,
            uncertain_fields=uncertain,
        )

    paid, payment_evidence = _find_payment(text)
    total, total_evidence = _find_total(text, payment_evidence)
    if total is None:
        uncertain.append("total_minor")
    if paid == "full":
        paid = total
        status = "paid" if total is not None else "unknown"
    elif paid is None:
        status = "unknown"
        uncertain.append("received_minor")
    elif total is not None and paid > total:
        paid, status = None, "unknown"
        uncertain.append("received_minor")
    else:
        status = "debt" if paid == 0 else "paid" if paid == total else "partial"
    if customer is None:
        uncertain.append("customer_query")
    if description is None:
        uncertain.append("description")
    return Extraction(
        transcript=text,
        kind="sale",
        customer_query=customer,
        description=description,
        total_minor=total,
        received_minor=paid,
        amount_minor=None,
        payment_status=status,
        total_evidence=total_evidence,
        payment_evidence=payment_evidence,
        amount_evidence=None,
        uncertain_fields=uncertain,
    )


class LocalProvider:
    max_attempts = 1

    def __init__(self, home: Path, *, transport=None):
        self.home = home
        self.transport = transport
        self.lock = asyncio.Lock()

    async def chat(self, instructions, payload, schema):
        async with httpx.AsyncClient(
            timeout=24, follow_redirects=False, trust_env=False, transport=self.transport
        ) as client:
            response = await client.post(
                OLLAMA + "/api/chat",
                json={
                    "model": MODEL,
                    "stream": False,
                    "think": False,
                    "keep_alive": 0,
                    "messages": [
                        {"role": "system", "content": instructions},
                        {"role": "user", "content": payload},
                    ],
                    "format": schema,
                    "options": {
                        "temperature": 0,
                        "num_ctx": 2048,
                        "num_predict": 512,
                        "num_thread": 4,
                        "num_gpu": 0,
                        "seed": 0,
                    },
                },
            )
            response.raise_for_status()
        body = strict_json_object(response.content)
        if body.get("done") is not True or body.get("done_reason") != "stop":
            raise ValueError("Incomplete local generation")
        raw = body.get("message", {}).get("content")
        if not isinstance(raw, str) or len(raw) > 32000:
            raise ValueError("Invalid local model envelope")
        return strict_json_object(raw)

    async def transcribe(self, audio, locale):
        python = self.home / "asr-venv/Scripts/python.exe"
        if not python.is_file() or not (self.home / "models/whisper-base/model.bin").is_file():
            raise APIError(
                503, "AI_UNAVAILABLE", "Local ASR is not installed; use text/manual input"
            )
        process = await asyncio.create_subprocess_exec(
            sys._base_executable if os.name == "nt" else str(python),
            "-I",
            str(Path(__file__).with_name("local_transcribe.py")),
            locale,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            env={**os.environ, "HF_HUB_OFFLINE": "1", "HF_HUB_DISABLE_TELEMETRY": "1"},
        )
        try:
            output, _ = await process.communicate(audio)
        except BaseException:
            if process.returncode is None:
                process.kill()
                await process.wait()
            raise
        if process.returncode or len(output) > 32000:
            raise ValueError("Local ASR failed")
        result = strict_json_object(output)
        text = result.get("text")
        if not isinstance(text, str) or not 0 < len(text.strip()) <= 4000:
            raise ValueError("No usable local transcript")
        return text.strip()

    async def generate(self, *, text, audio, locale, retry):
        async with self.lock:
            if audio is not None:
                text = await self.transcribe(audio, locale)
            result = await self.chat(
                SYSTEM_PROMPT,
                json.dumps({"locale": locale, "text": text}, ensure_ascii=False),
                Extraction.model_json_schema(),
            )
            # Neither local LLM nor cloud LLM may rewrite authoritative input/STT.
            result["transcript"] = text
            return json.dumps(result, ensure_ascii=False)

    async def assistant(self, settings, payload):
        async with self.lock:
            result = await self.chat(INSTRUCTIONS, payload, OUTPUT_SCHEMA)
            return json.dumps(result, ensure_ascii=False)


class SpeechOnlyProvider(LocalProvider):
    """Real ASR, explicitly no transaction extraction or invented field values."""

    async def generate(self, *, text, audio, locale, retry):
        if audio is None:
            raise APIError(
                503, "AI_UNAVAILABLE", "Text extraction is not configured; use manual input"
            )
        async with self.lock:
            transcript = await self.transcribe(audio, locale)
        return Extraction(
            transcript=transcript,
            kind="unknown",
            customer_query=None,
            description=None,
            total_minor=None,
            received_minor=None,
            amount_minor=None,
            payment_status="unknown",
            total_evidence=None,
            payment_evidence=None,
            amount_evidence=None,
            uncertain_fields=[
                "kind",
                "customer_query",
                "total_minor",
                "received_minor",
                "amount_minor",
                "description",
            ],
        ).model_dump_json()


class LocalRuleProvider(LocalProvider):
    """Offline Whisper/text -> conservative parser; never presented as an LLM."""

    async def generate(self, *, text, audio, locale, retry):
        if audio is not None:
            async with self.lock:
                text = await self.transcribe(audio, locale)
        if not isinstance(text, str) or not text.strip():
            raise APIError(422, "AI_INVALID_INPUT", "Text or audio is required")
        return parse_financial_command(text).model_dump_json()


def local_facts_answer(question, facts, days, locale, shop):
    """Answer narrow intents from authoritative facts, without a model call."""

    kk = locale == "kk"
    query = unicodedata.normalize("NFC", question).casefold().replace("ё", "е")
    by_key = {fact.key: fact for fact in facts if fact.key != "debtor"}
    debtors = [fact for fact in facts if fact.key == "debtor"]
    actions = []

    matches = [
        fact
        for fact in debtors
        if re.search(
            r"(?<!\w)"
            + re.escape(unicodedata.normalize("NFC", fact.label).casefold())
            + r"(?:дың|дің|тың|тің|ның|нің)?(?!\w)",
            query,
        )
    ]
    if len(matches) > 1:
        return (
            "Клиентті нақтылаңыз: бірнеше сәйкестік табылды."
            if kk
            else "Уточните клиента: найдено несколько совпадений.",
            [AssistantAction(kind="open_debts")],
        )
    matched = matches[0] if matches else None
    if matched:
        answer = (
            f"{matched.label} қарызы — {assistant_service.tenge(matched.value_minor)}."
            if kk
            else f"Долг клиента {matched.label} — {assistant_service.tenge(matched.value_minor)}."
        )
        actions.append(AssistantAction(kind="open_debts"))
        return answer, actions

    debt_question = any(word in query for word in ("қарыз", "долж", "долг"))
    who_question = any(word in query for word in ("кім", "кто", "больше", "көп"))
    if debt_question and who_question:
        if debtors:
            top = debtors[0]
            answer = (
                f"Ең көп қарыз — {top.label}: {assistant_service.tenge(top.value_minor)}."
                if kk
                else f"Больше всего должен {top.label}: {assistant_service.tenge(top.value_minor)}."
            )
        else:
            answer = "Қазір ешкім қарыз емес." if kk else "Сейчас никто не должен."
        actions.append(AssistantAction(kind="open_debts"))
        return answer, actions

    today = any(word in query for word in ("бүгін", "сегодня"))
    sales = any(word in query for word in ("сат", "прод"))
    receipts = any(word in query for word in ("түсті", "түсім", "получ", "поступ"))
    if today and sales:
        amount = by_key["today_sales"].value_minor
        return (
            f"Бүгінгі сатылым — {assistant_service.tenge(amount)}."
            if kk
            else f"Продажи сегодня — {assistant_service.tenge(amount)}.",
            [AssistantAction(kind="open_history")],
        )
    if receipts:
        explicit_period = bool(re.search(r"\b(?:күн|дней|дня|недел|апта)", query))
        key = "today_receipts" if today or (kk and not explicit_period) else "receipts"
        amount = by_key[key].value_minor
        return (
            f"Бүгін түскен ақша — {assistant_service.tenge(amount)}."
            if key == "today_receipts" and kk
            else f"Поступления сегодня — {assistant_service.tenge(amount)}."
            if key == "today_receipts"
            else f"Соңғы {days} күндегі түсім — {assistant_service.tenge(amount)}."
            if kk
            else f"Поступления за последние {days} дней — {assistant_service.tenge(amount)}.",
            [AssistantAction(kind="open_analytics")],
        )
    return assistant_service.fallback(question, facts, days, locale, shop)


class LocalFactsAssistant(assistant_service.Assistant):
    """Read-only local assistant; its response source remains `facts`, never `ai`."""

    def __init__(self, settings):
        super().__init__(settings)
        self.enabled = True

    async def answer(self, *, question, facts, days, locale, shop):
        answer, actions = local_facts_answer(question, facts, days, locale, shop)
        return answer, actions, "facts"


class WhisperExtractionProvider(LocalProvider):
    """Local speech recognition followed by the existing configured text adapter.

    One request-scoped provider preserves fallback/deadline state. The normalized
    recording never leaves this laptop; only its transcript reaches the provider.
    Outer extract() retains its deadline and all existing factual validation.
    """

    def __init__(self, home, plan):
        super().__init__(home)
        self.plan = plan

    def for_request(self):
        return WhisperExtractionRequest(self, self.plan.for_request())


class WhisperExtractionRequest:
    max_attempts = 1  # No additional paid parsing retries in this local bridge.

    def __init__(self, speech, provider):
        self.speech, self.provider = speech, provider

    async def generate(self, *, text, audio, locale, retry):
        if audio is not None:
            async with self.speech.lock:
                text = await self.speech.transcribe(audio, locale)
        raw = await self.provider.generate(text=text, audio=None, locale=locale, retry=False)
        data = strict_json_object(raw)
        # Audio requests have no authoritative text in outer extract(). Pin STT
        # here so a provider cannot replace what the user actually said.
        data["transcript"] = text
        return json.dumps(data, ensure_ascii=False)
