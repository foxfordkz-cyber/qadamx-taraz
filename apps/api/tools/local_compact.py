"""Experimental local LLM adapter. No database, cloud fallback or money writes."""

from app.services.ai import Extraction
from app.services.extraction_grounding import money_from_quote
from tools.local_ai import LocalProvider

PROMPT = """Extract ONE transaction from Russian/Kazakh text. Return JSON only.
kind: sale/repayment/unknown. Саттым/бердім/продал/взял = sale.
Қайтарды/погасил/вернул долг = repayment. Төледі/оплатил/получил = payment.
customer: person's name, or null. description: goods mentioned, or null.
total_quote: exact sale amount quote. paid_quote: exact payment clause including verb.
repayment_quote: exact repayment amount quote. Copy quotes from input, never calculate.
payment: partial/paid/debt/unknown. paid only explicit full payment; debt only explicit
zero payment/all on credit. Unspecified payment is unknown and paid_quote=null.
Contradictions, multiple transactions or unsupported requests: kind=unknown.
No invented names or numbers. Missing fields are null. Сомаларды ойдан шығарма.
"""
SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "kind": {"type": "string", "enum": ["sale", "repayment", "unknown"]},
        "payment": {"type": "string", "enum": ["partial", "paid", "debt", "unknown"]},
        **{
            key: {"type": ["string", "null"]}
            for key in ("customer", "description", "total_quote", "paid_quote", "repayment_quote")
        },
    },
    "required": [
        "kind",
        "payment",
        "customer",
        "description",
        "total_quote",
        "paid_quote",
        "repayment_quote",
    ],
}


class CompactLocalProvider(LocalProvider):
    async def generate(self, *, text, audio, locale, retry):
        async with self.lock:
            if audio is not None:
                text = await self.transcribe(audio, locale)
            result = await self.chat(PROMPT, text, SCHEMA)
            if set(result) != set(SCHEMA["required"]):
                raise ValueError("Incomplete local extraction")
            for key in ("total_quote", "paid_quote", "repayment_quote"):
                quote = result[key]
                if quote is not None and (not isinstance(quote, str) or quote not in text):
                    raise ValueError("Ungrounded local quote")
            total = money_from_quote(result["total_quote"]) if result["total_quote"] else None
            paid = money_from_quote(result["paid_quote"]) if result["paid_quote"] else None
            amount = (
                money_from_quote(result["repayment_quote"]) if result["repayment_quote"] else None
            )
            # Outer extract() performs the same financial factual validation as cloud providers.
            return Extraction(
                transcript=text,
                kind=result["kind"],
                customer_query=result["customer"],
                description=result["description"],
                total_minor=total,
                received_minor=paid,
                amount_minor=amount,
                payment_status=result["payment"],
                total_evidence=result["total_quote"],
                payment_evidence=result["paid_quote"],
                amount_evidence=result["repayment_quote"],
                uncertain_fields=[],
            ).model_dump_json()


if __name__ == "__main__":
    import asyncio
    import json
    import time
    from pathlib import Path

    from app.services.ai import extract
    from tools.local_compact_eval import CASES

    async def evaluate():
        rows = []
        for label, command, expected in CASES:
            start = time.monotonic()
            row = {"case": label}
            try:
                result = await extract(CompactLocalProvider(Path.cwd()), text=command)
                row["result"] = result.model_dump()
                row["correct_amounts"] = [result.total_minor, result.received_minor] == [
                    value * 100 if value is not None else None for value in expected
                ]
            except Exception as error:
                row["error"] = type(error).__name__
            row["seconds"] = round(time.monotonic() - start, 3)
            print(json.dumps(row, ensure_ascii=True), flush=True)
            rows.append(row)
        path = Path(__file__).resolve().parents[3] / "tmp/local-compact-full.json"
        path.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")

    asyncio.run(evaluate())
