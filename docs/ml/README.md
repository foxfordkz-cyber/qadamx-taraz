# ML in Qadam: which models are ours

| Id | Feature | Model | Trained by us? | Status |
|---|---|---|---|---|
| A | 7-day forecast with range (28+ days) | Small MLP (6 tanh units, pure Python), range from last-14-day errors | **Yes**, trained per request on the shop's own days | live; [report](range-forecast-report.md); measured on synthetic shops only |
| A2 | 7-day forecast (112+ days) | Conv1D, JSON weights | **Yes** | live in `/lab/deep-learning/week` |
| A3 | Research forecast | Ridge on lags (`ridge-lags-v1`), needs 98 (7-day) / 144 (30-day) complete days | **Yes** (closed form at request time) | live in the research API |
| A4 | GRU / LSTM / MLP comparison, 7-3-7 autoencoder | Pure-Python small networks, UCI Online Retail | **Yes**, on public UK retail data | live, a study not the user's shop |
| B | KZ/RU sale-phrase parser | Compact token-tagging model, ONNX | **Yes** (planned, synthetic labelled data) | **not built** |
| C | Notebook photo → text → draft | Gemini (third-party), called from the server | **No. Not trained, tuned or hosted by us** | live (`/lab/photo-text`), seller confirms |
| D | Chat, voice → draft, "what to do today" wording | Gemini (third-party) | **No** | live; "today" list itself is rule-based |

## Rules for every ML feature

- Model C must be labelled in the UI (RU and KZ) and in docs as using a
  third-party model. Never present it as Qadam's own model. Approved UI wording:
  - RU: «Распознавание фото выполняет сторонняя AI-модель, не обученная командой Qadam. Проверьте каждую запись.»
  - KZ: «Фотоны тану Qadam командасы үйретпеген үшінші тарап AI-моделімен орындалады. Әр жазбаны тексеріңіз.»
- AI/ML only creates drafts; a record exists only after the seller confirms it.
- Synthetic or public data is labelled as such in UI and docs. Real daily totals
  need an owner's consent: [research-consent.md](../research-consent.md); with fewer
  than 98 complete days the forecast says "insufficient data".
- Photos are not stored. No secrets, customer data or audio are committed.
