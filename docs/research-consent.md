# Research consent / Зерттеуге келісім / Согласие на исследование

Used only when a seller agrees to share **anonymized daily sales totals** with the
Qadam diploma research. Without a filled consent record the export script refuses
to run (`apps/api/app/export_daily_totals.py`).

## Қазақша

**Qadam Business зерттеуіне қатысуға келісім**

1. Мен, сауда нүктесінің иесі, Qadam Business дипломдық зерттеуіне қатысуға өз еркіммен келісемін.
2. Зерттеуге тек **күн сайынғы сатылым сомасы** беріледі: күні және сомасы (тиынмен, KZT). Клиент аттары, телефондар, борыш иелері, сипаттамалар және аудио берілмейді.
3. Дерек сатылым болжамы моделін салыстыру үшін ғана қолданылады. Нәтиже жеке бизнеске кепілдік емес.
4. Файл Git-ке жүктелмейді, жария жарияланбайды және үшінші тұлғаға берілмейді.
5. Келісімнен кез келген уақытта бас тартуға болады: бұл жағдайда дерек экспортталмайды, бұрын алынған файл жойылады.
6. Қатыспау Qadam-ды пайдалануға әсер етпейді.

## Русский

**Согласие на участие в исследовании Qadam Business**

1. Я, владелец торговой точки, добровольно соглашаюсь участвовать в дипломном исследовании Qadam Business.
2. Для исследования передаются только **дневные суммы продаж**: дата и сумма (в тиынах, KZT). Имена клиентов, телефоны, должники, описания и аудио не передаются.
3. Данные используются только для сравнения моделей прогноза продаж. Результат не гарантирует выручку конкретного бизнеса.
4. Файл не загружается в Git, не публикуется и не передаётся третьим лицам.
5. От согласия можно отказаться в любой момент: данные больше не выгружаются, ранее полученный файл удаляется.
6. Отказ от участия не влияет на использование Qadam.

## Consent record (filled by the researcher after the owner agrees)

Save outside Git (for example `private-exports/consent-<business>.json`):

```json
{
  "consent_version": "research-consent-v1",
  "business_id": "<business UUID>",
  "consented_at": "2026-11-01T10:00:00+05:00",
  "withdrawn": false
}
```

## Export

```bash
cd apps/api
uv run python -m app.export_daily_totals \
  --business-id <business UUID> \
  --consent-file ../../private-exports/consent-<business>.json \
  --output ../../private-exports/daily-<business>.json --horizon 7
```

- Reads in a read-only transaction; demo businesses are refused unless `--allow-demo`.
- The output must be in a git-ignored path (`private-exports/`), otherwise it refuses.
- A 7-day forecast needs at least **98** complete days (30-day: 144). With fewer, the
  forecast reports `insufficient_data`, and every experiment must be labelled as
  public or synthetic data.
