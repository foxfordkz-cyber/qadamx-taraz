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
        "model",
        "модель болжам прогноз gru нейрон горизонт лаг терезе әдіс архитектура",
        "GRU (seed 42) алдыңғы 28 күн мен апта күнін пайдаланып, 7 немесе 30 күнге рекурсивті болжам жасайды."
        if kk
        else "GRU (seed 42) строит рекурсивный прогноз на 7 или 30 дней по предыдущим 28 дням и дню недели.",
        "PDF · §2.6, §3",
        UCI,
    )
    yield (
        "clean",
        "дайында тазала нөл нул обработ очист данн дерек деректер фильтр",
        "UK сатылымынан қайталанған жолдар, күшін жойған шоттар, саны не бағасы оң емес жолдар алынды. Жазбасыз күндерге 0 GBP қойылды."
        if kk
        else "В британской выборке исключены дубликаты, отмены и строки с неположительным количеством или ценой. Дни без подходящих записей заполнены 0 GBP.",
        "PDF · §2.2",
        UCI,
    )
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
    words = re.findall(r"[\w]+", question.lower())
    scored = []
    for p in corpus(locale)[:5]:
        keys = p[1].split()
        score = sum(
            1 for w in words if any(w == k or (len(k) >= 3 and w.startswith(k)) for k in keys)
        )
        if score:
            scored.append((score, p))
    scored.sort(key=lambda x: -x[0])
    return [p for s, p in scored[:3] if s == scored[0][0]]


async def answer(question, locale):
    docs = retrieve(question, locale)
    refs = [dict(text=p[2], source=p[3], url=p[4]) for p in docs]
    if not docs:
        return dict(mode="empty", sources=[], answer="")
    # Constrained generation: the small model composes its answer by choosing
    # evidence sentences. All displayed amounts and citations come from the corpus.
    options = [str(i + 1) for i in range(len(docs))]
    schema = {
        "type": "object",
        "properties": {
            "evidence": {
                "type": "array",
                "items": {"type": "string", "enum": options},
                "minItems": 1,
                "maxItems": len(options),
            }
        },
        "required": ["evidence"],
    }
    body = dict(
        model="qwen3:0.6b",
        stream=False,
        think=False,
        format=schema,
        options=dict(temperature=0, num_ctx=1024, num_predict=64, num_thread=3),
        messages=[
            dict(
                role="system",
                content="Select supporting evidence sentence IDs to answer the question. Include every requested date. Return JSON.",
            ),
            dict(
                role="user",
                content=json.dumps(
                    {
                        "question": question,
                        "evidence": dict(zip(options, [x["text"] for x in refs])),
                    },
                    ensure_ascii=False,
                ),
            ),
        ],
    )
    try:
        async with httpx.AsyncClient(trust_env=False, timeout=75) as client:
            response = await client.post("http://127.0.0.1:11434/api/chat", json=body)
            response.raise_for_status()
        ids = json.loads(response.json()["message"]["content"])["evidence"]
        if not isinstance(ids, list) or not ids or not all(i in options for i in ids):
            raise ValueError("Invalid evidence")
        if any(p[0][:1].isdigit() for p in docs) and set(ids) != set(options):
            raise ValueError("Incomplete date coverage")
        selected = list(dict.fromkeys(ids))
        return dict(
            mode="qwen3:0.6b",
            sources=refs,
            answer=" ".join(refs[int(i) - 1]["text"] for i in selected),
        )
    except (httpx.HTTPError, ValueError, TypeError, KeyError):
        return dict(mode="retrieval", sources=refs, answer="")
