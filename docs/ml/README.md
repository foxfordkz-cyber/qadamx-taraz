# ML in Qadam: which models are ours

| Id | Feature | Model | Trained by us? | Status |
|---|---|---|---|---|
| A | Sales forecast | Baselines + ridge today (research branch); small GRU/LSTM planned, ONNX | **Yes** (ridge: closed-form fit at request time; GRU/LSTM: planned in `ml/`) | planned, no neural result yet |
| B | KZ/RU sale-phrase parser | Compact token-tagging model, ONNX | **Yes** (planned, synthetic labelled data) | planned |
| C | Notebook photo → draft entries | Third-party vision-capable AI provider, called from the server | **No. Not trained, tuned or hosted by us** | planned |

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
