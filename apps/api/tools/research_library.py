"""Index the approved course pages and versioned Qadam documentation on this laptop."""

import json
import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DOCS = {
    "analytics": ("ANALYTICS_API.md", "Аналитика · сатылым қарыз түсім қайтарым төлем сауда"),
    "research": ("RESEARCH_API.md", "Зерттеу · прогноз риск тәуекел болжау"),
    "customers": (
        "CUSTOMER_RECOVERY_API.md",
        "Клиент · повтор дубль қайталау сақтау идемпотентность",
    ),
    "voice": ("AI_INTEGRATION.md", "Дауыс · голос аудио растау черновик нобай"),
}
TOPICS = {
    5: "сатылым болжау прогнозирование продаж",
    7: "сату тарих қатар временной ряд",
    8: "базалық модель сезонный прогноз",
    11: "Тараз базар рынок торговля",
    12: "UCI UK тазалау очистка данных",
    13: "препроцессинг дубликаты preprocessing",
    14: "валидация train validation test уақыттық бөлу",
    15: "валидация утечка leakage болашақ ақпарат масштабирование",
    16: "архитектура GRU LSTM MLP",
    17: "рекурсия MAE RMSE метрика",
    19: "обучение seed эпоха",
    20: "сравнение моделей GRU LSTM MLP",
    21: "сравнение Ridge GRU",
    22: "ошибка қалдық остатки bias",
    23: "ограничения себеп причина ошибки",
    24: "валидация горизонт тест шектеу",
    25: "интеграция применение бизнес",
    26: "қорытынды выводы модель",
}
STOP = set(
    "как что это для или при кто мне чем почему такой если чтобы какие какая каков сколько почему зачем какие қандай қалай үшін қанша және неге туралы бойынша бар ма не мен мне можно the and with from this".split()
)


@lru_cache
def documents():
    pages = json.loads(
        (Path(__file__).with_name("research_data") / "coursework_pages.json").read_text(
            encoding="utf8"
        )
    )
    docs = {
        f"page-{p}": (f"Курстық жұмыс · PDF {p}", TOPICS[int(p)], body) for p, body in pages.items()
    }
    for key, (name, keywords) in DOCS.items():
        docs[key] = (
            name,
            keywords,
            (ROOT / "packages/contracts" / name).read_text(encoding="utf8"),
        )
    return docs


def terms(text):
    return [
        w if len(w) < 5 else w[:5]
        for w in re.findall(r"[а-яёәіңғүұқөһa-z0-9]+", text.lower())
        if len(w) > 1 and w not in STOP
    ]


@lru_cache
def index():
    chunks = []
    for key, (title, keywords, body) in documents().items():
        # Word windows overlap to preserve context across paragraph boundaries.
        words = body.split()
        for start in range(0, len(words), 90):
            excerpt = " ".join(words[start : start + 115])
            if not excerpt:
                continue
            chunks.append(
                (f"{key}-{start}", keywords, excerpt, title, f"/local/research-sources/{key}")
            )
            if start + 115 >= len(words):
                break
    return chunks


def ranked(question, extra, *, coursework_only=False):
    docs = index()
    if coursework_only:
        docs = [p for p in docs if p[0].startswith("page-") and not p[0].startswith("page-11-")]
    entries = [*extra, *docs]
    # Bilingual subject vocabulary routes a question to a document collection;
    # the response itself comes from retrieved text, never from these tags.
    domains = [
        (
            r"валидац|утечк.{0,16}будущ|болашақ ақпарат|масштабта|validation",
            ("page-14-", "page-15-"),
        ),
        (r"очищ|очист|дубликат|тазал|қайталанған жол|предобработ", ("page-12-", "page-13-")),
        (r"голос|дауы[сз]|микрофон|черновик|нобай", ("voice-",)),
        (r"клиент|customer|идемпотент", ("customers-",)),
        (r"қарыз|долг|задолж|погаш|поступлен|түсім|доплат", ("analytics-",)),
    ]
    query = question.lower()
    if re.search(r"қате|ошиб|mae|rmse", query) and re.search(r"\b(7|30)\b", query):
        return [p for p in extra if p[0] == "metrics" + re.search(r"\b(7|30)\b", query)[1]]
    prefixes = tuple(p for pattern, keys in domains if re.search(pattern, query) for p in keys)
    if prefixes:
        entries = [p for p in entries if p[0].startswith(prefixes)]
    equivalents = [
        (r"возраст|жас[ыы]?|давност", "debt_aging возраст давность"),
        (r"қарыз", "долг долгам задолженность"),
        (
            r"қайта сақ|повторн.{0,15}созда|результат.{0,20}клиент",
            "customer-creation-result durable lookup receipt",
        ),
        (r"нобай|дауыс", "черновик аудио"),
        (r"очист|тазала|очищ", "дубликаты preprocessing тазалау"),
        (r"будущ|утечк|болашақ", "болашақ validation масштабтау"),
    ]
    question += " " + " ".join(s for pat, s in equivalents if re.search(pat, query))
    counts = [Counter(terms(p[1] + " " + p[2])) for p in entries]
    words = set(terms(question))
    if not words:
        return []
    scores = [0.0] * len(entries)
    for word in words:
        df = sum(word in c for c in counts)
        if not df:
            continue
        idf = math.log(1 + (len(entries) - df + 0.5) / (df + 0.5))
        for i, c in enumerate(counts):
            tf = c[word]
            if tf:
                scores[i] += idf * tf / (tf + 1.2 * (0.25 + 0.75 * c.total() / 85))
    order = sorted(range(len(entries)), key=lambda i: -scores[i])
    result = []
    for i in order:
        if scores[i] < max(0.015 if prefixes else 1.3, scores[order[0]] * 0.39):
            break
        if sum(p[4] == entries[i][4] for p in result) >= 2:
            continue
        result.append(entries[i])
        if len(result) == 2:
            break
    return result
