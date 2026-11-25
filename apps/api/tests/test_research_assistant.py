import asyncio
import json

import httpx
import pytest

from tools import coursework_lab as lab


def ask(question, scope="auto", **options):
    return asyncio.run(lab.answer(question, "kk", scope=scope, **options))


def generate(monkeypatch, response, structured):
    async def local(messages, *, structured: bool):
        assert structured is expected
        assert messages[-1]["role"] == "user"
        return "qwen-test", response

    expected = structured
    monkeypatch.setattr(lab, "local_generate", local)


@pytest.mark.parametrize(
    "question",
    [
        "Неге күн мен түн ауысады?",
        "Неге Айдың пішіні ай бойы өзгеріп көрінеді?",
        "Почему на Земле бывает день и ночь?",
    ],
)
def test_unrelated_question_is_general_without_project_citations(monkeypatch, question):
    generate(monkeypatch, "Жер өз осінен айналады.", False)
    result = ask(question)
    assert result["basis"] == "general"
    assert result["sources"] == []


@pytest.mark.parametrize("scope", ["sources", "auto"])
def test_project_question_cites_actual_basket_artifact(monkeypatch, scope):
    generate(monkeypatch, '{"answer":"1685 чек.","citations":[1]}', True)
    result = ask("QadamX себет моделі неше чекпен тексерілді?", scope)
    assert result["basis"] == "sources"
    assert result["sources"][0]["url"] == "/local/research-sources/basket"


@pytest.mark.parametrize("ids, text", [([2], "10"), ([True], "10"), ([1], "99"), ([], "10")])
def test_note_requires_valid_reference_and_numbers(monkeypatch, ids, text):
    generate(monkeypatch, json.dumps(dict(answer=text, citations=ids)), True)
    result = ask("Қашан?", "text", note="Сағат 10-да.")
    assert result["mode"] == "retrieval"
    assert not result["answer"]


def test_note_is_used_without_a_project_or_external_link(monkeypatch):
    generate(monkeypatch, '{"answer":"Сағат 10-да.","citations":[1]}', True)
    result = ask("Үйірме қашан?", "text", note="Үйірме сағат 10-да.")
    assert result["basis"] == "text"
    assert result["sources"] == [
        dict(text="Үйірме сағат 10-да.", source="Сіздің мәтініңіз · §1", url=None)
    ]


@pytest.mark.parametrize(
    "question, scope, mode",
    [
        ("Бүгін қанша саттым?", "auto", "shop"),
        ("Асқардың қарызы қанша?", "auto", "shop"),
        ("Какая сегодня погода в Таразе?", "general", "live"),
        ("Қандай дерек бар?", "text", "empty"),
        ("2026-05-12", "auto", "empty"),
    ],
)
def test_unavailable_evidence_does_not_call_model(monkeypatch, question, scope, mode):
    def unexpected(*args, **kwargs):
        pytest.fail("No inference expected")

    monkeypatch.setattr(lab, "local_generate", unexpected)
    assert ask(question, scope)["mode"] == mode


def test_local_file_passages_keep_filename_and_find_late_text():
    files = [
        ("hardware.md", "Магазин продаёт материнские платы."),
        ("agenda.txt", ("Библиотека открыта каждый день. " * 55) + "Робототехника в 17:30."),
    ]
    refs = lab.text_sources("Когда робототехника?", "", "ru", files)
    assert refs and refs[0]["source"].startswith("agenda.txt · §")
    assert "17:30" in refs[0]["text"]
    assert not lab.text_sources("Астрономия?", "", "ru", files)


def test_oversized_upload_rejected_before_inference():
    from pydantic import ValidationError

    from tools.local_ai_routes import CourseworkQuestion

    for files in [[{"name": "x", "text": "a"}] * 5, [{"name": "x", "text": "a" * 32769}]]:
        with pytest.raises(ValidationError):
            CourseworkQuestion(question="?", locale="ru", scope="text", files=files)


def test_offline_keeps_source_excerpts(monkeypatch):
    async def offline(*args, **kwargs):
        raise httpx.ConnectError("local engine unavailable")

    monkeypatch.setattr(lab, "local_generate", offline)
    result = ask("QadamX себет моделі неше чекпен тексерілді?")
    assert result["mode"] == "offline"
    assert result["sources"]
    assert not result["answer"]
