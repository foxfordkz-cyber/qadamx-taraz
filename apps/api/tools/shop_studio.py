"""Private, read-only experiments for the active shop and loopback language model."""

import math
import re
from datetime import date
from decimal import Decimal
from statistics import median

import httpx

from app.errors import APIError
from app.services.strict_json import strict_json_object
from tools.retail_autoencoder import encoded_score, fit_encoded, windows


def scan_shop(history):
    # Fit to this shop only. Reserve 28 calibration days and 7 recent days.
    rows = history[-180:]
    fit, validation, last = rows[:-35], rows[-35:-7], rows[-7:]
    common = {"available": len(rows), "required": 91}
    if len(rows) < 91:
        return {**common, "state": "short"}
    values = [r["sales_minor"] / 100 for r in fit]
    if sum(v > 0 for v in values) < 7 or len(set(values)) < 2:
        return {**common, "state": "sparse"}

    def weekday(row):
        return date.fromisoformat(str(row["date"])).weekday()

    # Remove the shop's ordinary weekday/weekend rhythm using fit data only.
    typical = [
        median(math.log1p(r["sales_minor"] / 100) for r in fit if weekday(r) == d) for d in range(7)
    ]

    def deviations(rows):
        return [math.log1p(r["sales_minor"] / 100) - typical[weekday(r)] for r in rows]

    model = fit_encoded(deviations(fit), scale_floor=0.10)
    calibration = sorted(encoded_score(model, w) for w in windows(deviations(validation)))
    threshold = calibration[math.ceil(0.95 * len(calibration)) - 1]
    outcomes = []
    for week in windows(validation[-6:] + last):
        result = encoded_score(model, deviations(week))
        outcomes.append(
            {
                "start": str(week[0]["date"]),
                "end": str(week[-1]["date"]),
                "total_minor": sum(r["sales_minor"] for r in week),
                "score": result,
                "flagged": result > threshold,
            }
        )
    return {
        **common,
        "state": "ready",
        "fit_days": len(fit),
        "threshold": threshold,
        "calibration_windows": len(calibration),
        "windows": sorted(outcomes, key=lambda w: -w["score"]),
    }


# Only numbers literally present in the seller's instruction can be suggested.
# The local model receives only the seller-entered plan and its candidate amounts.
FIELDS = ("goal", "sales", "collection")
AMOUNT_LITERAL = re.compile(
    r"(?<![\w.,+−-])(?P<digits>\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)"
    r"(?:\s*(?P<scale>мың|тысяч(?:а|и)?|тыс\.?|миллион(?:а|ов)?|млн))?"
    r"(?P<percent>\s*%)?(?!\w)",
    re.IGNORECASE,
)


def plan_amounts(text):
    amounts = {}
    for match in AMOUNT_LITERAL.finditer(text):
        digits = re.sub(r"\s", "", match["digits"]).replace(",", ".")
        unsupported_unit = re.match(
            r"\s*(?:миллиард|млрд|мың|тыс|миллион|млн)", text[match.end() :], re.I
        )
        if match["percent"] or unsupported_unit or len(digits) > 16:
            continue
        scale = (match["scale"] or "").lower()
        factor = 1000000 if scale.startswith(("миллион", "млн")) else 1000 if scale else 1
        amount = Decimal(digits) * factor
        if amount > 100000000 or amount != amount.quantize(Decimal("0.01")):
            continue
        amounts[match.group()] = format(amount, ".2f").rstrip("0").rstrip(".")
    return amounts


PROMPT = """Interpret a Russian or Kazakh shop cash plan, as JSON. Assign money literals to roles:
goal = target total cash receipts for today; sales = planned additional sales; collection =
planned collection of existing debts. Copy each literal exactly from allowed amounts. If a role
is not explicit, return null. Never invent numbers or calculate. Do not assign percentages.
Examples of roles: мақсат/цель -> goal; сатамын/продажи -> sales;
қарыздан қайтады/вернут долг -> collection."""


async def interpret_plan(text, *, ask=None):
    """`ask(system, user, schema) -> JSON text` selects the model: local Ollama or hosted Gemini."""
    amounts = plan_amounts(text)
    if not amounts:
        return dict.fromkeys(FIELDS)
    field_schema = {"type": ["string", "null"], "enum": [*amounts, None]}
    schema = {
        "type": "object",
        "properties": {field: field_schema for field in FIELDS},
        "required": list(FIELDS),
        "additionalProperties": False,
    }
    user = text + "\nAllowed amounts: " + ", ".join(amounts)
    try:
        if ask is not None:
            raw = await ask(PROMPT, user, schema)
        else:
            body = {
                "model": "qwen3:1.7b",
                "stream": False,
                "think": False,
                "options": {"temperature": 0, "num_predict": 120, "num_ctx": 1536, "num_thread": 3},
                "format": schema,
                "messages": [
                    {"role": "system", "content": PROMPT},
                    {"role": "user", "content": user},
                ],
            }
            async with httpx.AsyncClient(trust_env=False, timeout=120) as client:
                reply = await client.post("http://127.0.0.1:11434/api/chat", json=body)
                reply.raise_for_status()
            raw = reply.json()["message"]["content"]
        result = strict_json_object(raw)
        if set(result) != set(FIELDS) or any(
            v is not None and v not in amounts for v in result.values()
        ):
            raise ValueError("Invalid amount")
        return {k: amounts[v] if v is not None else None for k, v in result.items()}
    except (ValueError, KeyError, TypeError, httpx.HTTPError) as exc:
        raise APIError(
            503, "LOCAL_MODEL_UNAVAILABLE", "The model did not produce a verified plan"
        ) from exc
