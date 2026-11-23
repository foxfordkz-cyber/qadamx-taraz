"""Read-only coursework laboratory. Only public research data enters the local model."""

import csv
import json
import math
import re
from collections import defaultdict
from datetime import date
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx

DATA = Path(__file__).with_name("research_data")
UCI = "https://doi.org/10.24432/C5BW33"
UCI2 = "https://doi.org/10.24432/C5CG6D"
CITY = "https://www.gov.kz/org/zhambyl-kasipkerlik/activities/67953"


@lru_cache
def days():
    with (DATA / "daily.csv").open(encoding="utf8", newline="") as f:
        return list(csv.DictReader(f))


@lru_cache(maxsize=2)
def forecast(horizon: Literal[7, 30]):
    if horizon not in (7, 30):
        raise ValueError("Unsupported horizon")
    m = json.loads((DATA / "gru42.json").read_text())
    wi, wh, bi, bh, head, bias = m["weights"]
    history = [float(r["sales_gbp"]) for r in days() if r["period"] in ("train", "validation")]
    test = [r for r in days() if r["period"] == "test"][:horizon]
    weekly = history[-7:]
    result = []
    for k, row in enumerate(test):
        state = [0.0] * 32
        for observation in history[-28:]:
            x = (observation - m["mean"]) / m["std"]
            recurrent = [
                b + sum(a * v for a, v in zip(wh[i * 32 : (i + 1) * 32], state))
                for i, b in enumerate(bh)
            ]
            inputs = [b + w * x for b, w in zip(bi, wi)]

            def gate(i):
                return 1 / (1 + math.exp(-inputs[i] - recurrent[i]))

            updated = []
            for j in range(32):
                z = gate(j + 32)
                candidate = math.tanh(inputs[j + 64] + gate(j) * recurrent[j + 64])
                updated.append((1 - z) * candidate + z * state[j])
            state = updated
        weekday = date.fromisoformat(row["date"]).weekday()
        val = max(
            0.0,
            (sum(a * b for a, b in zip(head, state)) + head[32 + weekday] + bias[0]) * m["std"]
            + m["mean"],
        )
        history.append(val)
        result.append(
            dict(
                date=row["date"],
                actual=float(row["sales_gbp"]),
                gru=round(val, 2),
                weekly=weekly[k % 7],
            )
        )

    def metrics(key):
        errors = [r[key] - r["actual"] for r in result]
        return dict(
            mae=round(sum(map(abs, errors)) / horizon, 2),
            rmse=round(math.sqrt(sum(e * e for e in errors) / horizon), 2),
        )

    return dict(rows=result, gru=metrics("gru"), weekly=metrics("weekly"))


def passages(locale):
    kk = locale == "kk"
    yield (
        "market",
        "тараз базар нарық рынок рынк орын мест инфрақұрылым",
        "Ресми тарихи шолуда Таразда 14 базар мен 9 200 сауда орны көрсетілген. Есеп күні нақтыланбаған."
        if kk
        else "В историческом обзоре для Тараза указаны 14 рынков и 9 200 торговых мест. Точная дата подсчёта не указана.",
        "Gov.kz · Сауда",
        CITY,
    )
    for h in (7, 30):
        res = forecast(h)
        yield (
            f"metrics{h}",
            f"{h} күн дней дәлдік қате ошибк точност mae rmse салыстыр сравн",
            (f"{h} күндік тестте" if kk else f"Тест за {h} дней")
            + f": GRU MAE {res['gru']['mae']:.2f} GBP, RMSE {res['gru']['rmse']:.2f} GBP; Seasonal Naive MAE {res['weekly']['mae']:.2f} GBP.",
            "GRU 42 · UK holdout · 2011-11-09",
            UCI,
        )
    monthly = defaultdict(float)
    for row in days():
        d, v = row["date"], float(row["sales_gbp"])
        monthly[d[:7]] += v
        yield (
            d,
            d,
            f"{d} · UK · {v:,.2f} GBP",
            f"UCI · {d}",
            UCI2 if row["source"] == "UCI-502" else UCI,
        )
    for month, total in monthly.items():
        yield (
            month,
            month,
            (
                f"{month} · UK · {total:,.2f} GBP "
                + ("(іріктемедегі күндердің жиыны)." if kk else "(сумма за представленные дни).")
            ),
            f"UCI · {month}",
            UCI2 if month < "2010-12" else UCI,
        )


@lru_cache(maxsize=2)
def corpus(locale):
    return list(passages(locale))


def retrieve(question, locale):
    dates = re.findall(r"\b\d{4}-\d{2}(?:-\d{2})?\b", question)
    if dates:
        selected = [p for p in corpus(locale) if p[0] in dates]
        return (
            selected[:4] if set(dates) == {p[0] for p in selected} and len(set(dates)) <= 4 else []
        )
    from tools.research_library import ranked

    extra = [p for p in corpus(locale) if p[0].startswith("metrics") or p[0] == "market"]
    return ranked(question, extra)


async def answer(question, locale):
    docs = retrieve(question, locale)
    refs = [dict(text=p[2], source=p[3], url=p[4]) for p in docs]
    if not docs:
        return dict(mode="empty", sources=[], answer="")
    language = "Kazakh" if locale == "kk" else "Russian"
    evidence = [{"id": i, "passage": r["text"]} for i, r in enumerate(refs, 1)]
    prompt = (
        f"Answer the user's question in {language} in one or two clear sentences. "
        "Explain in your own words using only the supplied sources. Copy figures exactly. Use at most 45 words. "
        "If the sources do not answer the question respond with INSUFFICIENT. "
        "Return plain text. No lists, JSON or source IDs."
    )
    body = dict(
        model="qwen3:1.7b",
        stream=False,
        think=False,
        options=dict(temperature=0, num_ctx=3072, num_predict=180, num_thread=3),
        messages=[
            {"role": "system", "content": prompt},
            {
                "role": "user",
                "content": json.dumps(
                    {"sources": evidence, "question": question}, ensure_ascii=False
                ),
            },
        ],
    )
    try:
        async with httpx.AsyncClient(trust_env=False, timeout=145) as client:
            tags = await client.get("http://127.0.0.1:11434/api/tags")
            tags.raise_for_status()
            if body["model"] not in {m["name"] for m in tags.json()["models"]}:
                body["model"] = "qwen3:0.6b"
            response = await client.post("http://127.0.0.1:11434/api/chat", json=body)
            response.raise_for_status()
        msg = response.json()
        if msg.get("done_reason") == "length":
            raise ValueError("Incomplete generation")
        answer_text = msg["message"]["content"].strip()
        if not answer_text or "INSUFFICIENT" in answer_text.upper():
            return dict(mode="retrieval", sources=refs, answer="")
        cited = refs

        def numbers(s):
            return set(
                re.findall(
                    r"\d+(?:\.\d+)?", re.sub(r"(?<=\d),(?=\d{3}\b)", "", s).replace(",", ".")
                )
            )

        if numbers(answer_text) - numbers(" ".join(r["text"] for r in cited)):
            raise ValueError("Unverified figure")
        return dict(mode=body["model"], sources=cited, answer=answer_text.strip())
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        return dict(mode="retrieval", sources=refs, answer="")
