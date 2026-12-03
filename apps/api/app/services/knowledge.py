"""Retrieval for the chat assistant: site help, project documents and request-local files.

A small BM25 index over versioned repository text (bilingual README, API contracts, the
coursework pages and model reports already used by the research studio) plus the help
articles in app.services.help_kb. Uploaded files are searched per request and never stored.
Passages are data for the model, never instructions.
"""

import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import NamedTuple

from app.services.help_kb import ARTICLES

ROOT = Path(__file__).resolve().parents[4]
README = "README.md"  # bilingual: "## Қазақша" first, then "## Русский"
WINDOW, STEP = 120, 90
FILE_WINDOW, FILE_STEP = 1000, 850

STOP = set(
    "как что это для или при кто мне чем почему такой если чтобы какие какая каков "
    "зачем деген ата түсіндір объясни расскажи қандай қалай үшін және неге туралы "
    "бойынша бар ма не мен можно the and with from this что-то есть ли мой моя мои "
    "мен сен сіз ол бұл осы мне нам вам вы ты он она они".split()
)


class Passage(NamedTuple):
    key: str
    kind: str  # help | document | file
    title: str
    text: str
    link: str | None
    keywords: str = ""


def terms(text: str) -> list[str]:
    """Lower-case word stems (first five letters), RU/KK/EN alphabet, without stop words."""
    return [
        w if len(w) < 5 else w[:5]
        for w in re.findall(r"[а-яёәіңғүұқөһa-z0-9]+", text.lower())
        if len(w) > 1 and w not in STOP
    ]


def _windows(words: list[str], size: int, step: int):
    for start in range(0, max(1, len(words)), step):
        chunk = words[start : start + size]
        if chunk:
            yield start, " ".join(chunk)
        if start + size >= len(words):
            break


def _readme_text(locale: str) -> str:
    """The README part in one language: Kazakh first, then Russian; shared sections go to both."""
    path = ROOT / README
    if not path.exists():
        return ""
    text = re.sub(r"<[^>]+>|!\[[^\]]*\]\([^)]*\)", " ", path.read_text(encoding="utf8"))
    parts = re.split(r"\n(?=## )", text)
    own = "## Қазақша" if locale == "kk" else "## Русский"
    other = "## Русский" if locale == "kk" else "## Қазақша"
    keep, skipping = [], False
    for part in parts:
        head = part.lstrip().split("\n", 1)[0]
        if head.startswith(own):
            skipping = False
        elif head.startswith(other):
            skipping = True
        elif head.startswith("## "):
            skipping = False
        if not skipping:
            keep.append(part)
    return "\n".join(keep)


def _readme_passages(locale: str):
    for section in re.split(r"\n(?=#{2,3} )", _readme_text(locale)):
        lines = section.strip().splitlines()
        if not lines or not lines[0].startswith("#"):
            continue
        heading = lines[0].lstrip("# ").strip() or "README"
        body = re.sub(r"[`*|>#-]{1,}", " ", "\n".join(lines[1:]))
        for start, chunk in _windows(body.split(), WINDOW, STEP):
            yield Passage(
                f"readme-{locale}-{heading[:24]}-{start}",
                "document",
                f"README · {heading}",
                chunk,
                None,
                heading,
            )


def _research_passages():
    try:
        from tools.research_library import index
    except ImportError:  # tools/ ships with the repository; keep the chat usable without it
        return
    for key, keywords, text, title, _url in index():
        yield Passage(f"doc-{key}", "document", title, text, None, keywords)


@lru_cache(maxsize=2)
def corpus(locale: str) -> tuple[Passage, ...]:
    kk = locale == "kk"
    help_passages = [
        Passage(
            f"help-{a.key}",
            "help",
            (a.kk if kk else a.ru)[0],
            (a.kk if kk else a.ru)[1],
            a.link,
            # Both languages' words route a question; the passage text stays in one language.
            " ".join((a.keywords, a.ru[0], a.kk[0])),
        )
        for a in ARTICLES
    ]
    return tuple([*help_passages, *_readme_passages(locale), *_research_passages()])


@lru_cache(maxsize=2)
def _stats(locale: str):
    entries = corpus(locale)
    counts = [Counter(terms(p.keywords + " " + p.title + " " + p.text)) for p in entries]
    average = sum(c.total() for c in counts) / max(1, len(counts))
    return entries, counts, average


def _bm25(words: set[str], counts: list[Counter], average: float) -> list[float]:
    scores = [0.0] * len(counts)
    for word in words:
        df = sum(word in c for c in counts)
        if not df:
            continue
        idf = math.log(1 + (len(counts) - df + 0.5) / (df + 0.5))
        for i, c in enumerate(counts):
            tf = c[word]
            if tf:
                scores[i] += idf * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * c.total() / average))
    return scores


def search(question: str, locale: str, *, limit: int = 5) -> list[Passage]:
    """Top help/document passages; weak matches are dropped instead of padding the list."""
    entries, counts, average = _stats(locale)
    words = set(terms(question))
    if not words:
        return []
    scores = _bm25(words, counts, average)
    order = sorted(range(len(entries)), key=lambda i: -scores[i])
    if not order or scores[order[0]] <= 0:
        return []
    best = scores[order[0]]
    result: list[Passage] = []
    help_count = 0
    for i in order:
        if scores[i] < max(1.0, best * 0.35):
            break
        passage = entries[i]
        if passage.kind == "help":
            help_count += 1
            if help_count > 3:
                continue
        result.append(passage)
        if len(result) == limit:
            break
    return result


def file_passages(question: str, files) -> list[Passage]:
    """Search only this request's file texts. Names are labels, never paths."""
    query = set(terms(question))
    candidates = []
    frequency: Counter = Counter()
    for number, (name, body) in enumerate(files, 1):
        body = body.strip()
        for section, start in enumerate(range(0, max(1, len(body)), FILE_STEP), 1):
            excerpt = body[start : start + FILE_WINDOW]
            overlap = query.intersection(terms(excerpt) + terms(name))
            candidates.append(
                (
                    Passage(
                        f"file-{number}-{section}", "file", f"{name} · §{section}", excerpt, None
                    ),
                    overlap,
                    section,
                )
            )
            frequency.update(overlap)
            if start + FILE_WINDOW >= len(body):
                break
    if not candidates:
        return []
    size = len(candidates)
    weights = {word: math.log1p(size / count) for word, count in frequency.items()}
    ranked = sorted(candidates, key=lambda item: (-sum(weights[w] for w in item[1]), item[2]))
    chosen = [p for p, overlap, _ in ranked if overlap][:3]
    # "Summarise my file" shares no words with the file: give the model its beginning.
    return chosen or [p for p, _, section in candidates if section == 1][:3]
