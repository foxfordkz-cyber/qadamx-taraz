"""Synthetic actual-model fact selection trial; no DB and no external requests."""

import asyncio
import json
import time
from pathlib import Path

from tools.local_ai import LocalProvider

FACTS = {
    "today_sales": "Продажи сегодня / Бүгінгі сатылым",
    "today_receipts": "Поступления сегодня / Бүгін түскен ақша",
    "sales": "Продажи за последние 7 дней / Соңғы жеті күндегі сатылым",
    "receipts": "Поступления за последние 7 дней / Соңғы жеті күндегі түсім",
    "askar": "Долг клиента Асқар / Асқардың қарызы",
    "top": "Крупнейший долг / Ең көп қарыз",
    "unknown": "No relevant fact / дерек жоқ",
}
CASES = [
    ("Бүгін қанша саттым?", "today_sales"),
    ("Қанша ақша түсті?", "today_receipts"),
    ("Асқар қанша қарыз?", "askar"),
    ("Кімнің қарызы көп?", "top"),
    ("Сколько продал сегодня?", "today_sales"),
    ("Сколько денег поступило за последние семь дней?", "receipts"),
    ("Какая завтра погода?", "unknown"),
]


async def main():
    results = []
    for question, expected in CASES:
        start = time.monotonic()
        row = {"question": question, "expected": expected}
        try:
            result = await LocalProvider(Path.cwd()).chat(
                "Select the one financial fact relevant to the question. "
                "Return its key, unknown if none. No invented facts.",
                json.dumps({"facts": FACTS, "question": question}, ensure_ascii=False),
                {
                    "type": "object",
                    "properties": {"key": {"type": "string", "enum": list(FACTS)}},
                    "required": ["key"],
                    "additionalProperties": False,
                },
            )
            row.update(result=result, correct=result == {"key": expected})
        except Exception as error:
            row.update(error=type(error).__name__, correct=False)
        row["seconds"] = round(time.monotonic() - start, 3)
        print(json.dumps(row, ensure_ascii=True), flush=True)
        results.append(row)
    path = Path(__file__).resolve().parents[3] / "tmp/local-assistant-eval.json"
    path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    asyncio.run(main())
