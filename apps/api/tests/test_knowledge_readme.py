"""The bilingual README feeds the chat per language: KZ part for kk, RU part for ru."""

from app.services import knowledge


def test_readme_sections_follow_the_language():
    kk = {p.title for p in knowledge._readme_passages("kk")}
    ru = {p.title for p in knowledge._readme_passages("ru")}
    assert "README · Не істей алады" in kk and "README · Что умеет" not in kk
    assert "README · Что умеет" in ru and "README · Не істей алады" not in ru
    # Shared sections (the team) belong to both languages.
    assert "README · Команда · Авторы" in kk & ru


def test_team_question_finds_the_team_section():
    team = "README · Команда · Авторы"
    assert knowledge.search("Qadam жобасын кім жасады?", "kk")[0].title == team
    assert knowledge.search("Кто сделал проект Qadam?", "ru")[0].title == team
