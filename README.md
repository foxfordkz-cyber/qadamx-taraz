<p align="center">
  <img src="docs/assets/readme/banner-kk.svg" alt="Qadam — дауыспен сату, қарыздар бақылауда" width="100%">
</p>

<p align="center"><a href="#қазақша"><b>Қазақша</b></a> · <a href="#русский">Русский</a></p>

<p align="center">
  <a href="https://qadam-web-ct8e.onrender.com"><img src="https://img.shields.io/badge/live-qadam--web--ct8e.onrender.com-2A44FF?style=for-the-badge" alt="Сайт / Live site"></a>
  <a href="https://qadam-api-8uv3.onrender.com/api/v1/health"><img src="https://img.shields.io/badge/API-health-0C0C0E?style=for-the-badge" alt="API"></a>
  <a href="https://qadam-api-8uv3.onrender.com/docs"><img src="https://img.shields.io/badge/Swagger-docs-2F6F5A?style=for-the-badge&logo=swagger&logoColor=white" alt="Swagger"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Gemini-1A73E8?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini">
  <img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/Flutter-02569B?style=flat-square&logo=flutter&logoColor=white" alt="Flutter">
  <img src="https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=white" alt="Render">
</p>

<p align="center">
  <img src="docs/assets/readme/qadamx/map-day-1440.webp" alt="Тараздың 3D картасы: MART, Ауыл Береке, Қайқармет" width="100%">
</p>

---

## Қазақша

**QadamX** — Тараздағы базар және шағын дүкен сатушыларына арналған сату, төлем және қарыз есебі. Сатушы сатылымды қазақша не орысша айтады, жазады немесе дәптер бетін суретке түсіреді; AI нобай дайындайды, ал жазба тек сатушы растағаннан кейін сақталады. Сатып алушылар Тараздың 3D картасынан базарды тауып, дүкен витринасын көріп, өтінім қалдырады.

**Сайт:** [qadam-web-ct8e.onrender.com](https://qadam-web-ct8e.onrender.com) · **API:** [health](https://qadam-api-8uv3.onrender.com/api/v1/health), [Swagger](https://qadam-api-8uv3.onrender.com/docs). Тегін Render сервері ұйықтап қалса, бірінші сұрау 1 минутқа дейін созылады.

### Не істей алады

| | Мүмкіндік | Қайда |
|---|---|---|
| 🎙 | Дауыс не мәтін → сатылым нобайы: клиент, сома, алынған ақша, қарыз | `/seller/sale` |
| 📷 | Чек не дәптер суреті → мәтін → нобай (фото сақталмайды) | `/seller/sale?entry=photo` |
| ✦ | **Qadam AI чаты**: нүкте деректері, сайт анықтамасы, жоба құжаттары (RAG), өз файлыңыз және жалпы сұрақтар — дереккөзімен | әр беттегі AI батырмасы, `/seller/ai` |
| 💸 | Сату, ішінара төлем, қарыз, доплата, тарих, күн қорытындысы, WhatsApp ескертуі | `/seller/debts`, `/seller/history`, `/seller/summary` |
| 📋 | **Бүгін не істеу керек**: ең көбі 3 әрекет (ескі қарыз, еске салу мәтіні, күн қорытындысы), ереже бойынша серверлік фактілерден; AI тек мәтінін жақсарта алады. Демо режимде жоқ | `/seller` |
| 🗺 | Тараздың 3D картасы: күн/түн, үш базар, нақты мекенжай (2ГИС), карточка және дүкендер тізімі | `/`, `/venues` |
| 🏪 | Өз дүкеніңізді картаға шығару: базарды таңдау, сипаттама, каталог (баға, бар/жоқ) | `/seller/catalog` |
| 🧠 | Deep learning: 7 күндік болжам (Conv1D, 112 күннен; MLP аралықпен, 28 күннен), GRU/LSTM/MLP салыстыру, автоэнкодер, ақша стресс-тесті, шығынсыз баға | `/seller/deep-learning` |
| 🇰🇿 | Интерфейс KZ/RU, 360 px телефоннан 1440 px экранға дейін, WebGL жоқ болса — қарапайым тізім | барлық бет |

### Скриншоттар

<table>
  <tr>
    <td width="62%"><img src="docs/assets/readme/qadamx/map-night-card-1440.webp" alt="Түнгі 3D карта, Қайқармет карточкасы"><br><sub>3D карта түнде: базарды таңдағанда камера ұшып барады, карточкада мекенжай мен дүкендер</sub></td>
    <td width="38%" align="center"><img src="docs/assets/readme/qadamx/venues-kk-360.webp" alt="Алаңдар беті телефонда" width="78%"><br><sub>Телефонда (360 px, KZ)</sub></td>
  </tr>
  <tr>
    <td><img src="docs/assets/readme/qadamx/cabinet-kk-1440.webp" alt="Сатушы кабинеті"><br><sub>Кабинет: бүгінгі сатылым, қарыздар және AI</sub></td>
    <td align="center"><img src="docs/assets/readme/qadamx/sale-photo-kk-360.webp" alt="Сату: дауыс, мәтін, фото" width="78%"><br><sub>Сату: дауыс, мәтін не фото → нобай</sub></td>
  </tr>
  <tr>
    <td><img src="docs/assets/readme/qadamx/chat-kk-1440.webp" alt="Qadam AI чаты"><br><sub>Qadam AI чаты: сандар тек сервер фактілерінен, дереккөз белгіленеді</sub></td>
    <td><img src="docs/assets/readme/qadamx/ai-hub-ru-1440.webp" alt="AI құралдары"><br><sub>Барлық AI құралы және олардың қайда жұмыс істейтіні</sub></td>
  </tr>
  <tr>
    <td><img src="docs/assets/readme/qadamx/catalog-ru-1440.webp" alt="Витрина және каталог"><br><sub>Витрина: базарды таңдау, жариялау, каталог</sub></td>
    <td><img src="docs/assets/readme/qadamx/deep-learning-ru-1440.webp" alt="Deep learning беті"><br><sub>Deep learning және тәуекел құралдары</sub></td>
  </tr>
</table>

<sub>Скриншоттар live сайттан 03.12.2026 түсірілді. Кабинеттегі дүкен, клиент және сомалар — тексеруге арналған QA деректері, кейін жойылды.</sub>

### Архитектура

```mermaid
flowchart LR
  Web["Сайт · React 19, TypeScript, Vite,<br/>three.js / React Three Fiber"] -->|JWT| API
  App["Flutter қосымшасы"] -->|JWT| API
  Web --> Auth["Supabase Auth"]
  API["FastAPI · Render<br/>пайдаланушы + нүкте иелігі тексерісі"] --> DB[("Supabase PostgreSQL<br/>qadam схемасы, тиын")]
  API --> Gemini["Gemini 3.5 Flash Lite<br/>чат, дауыс, фото, нобай, RAG жауабы"]
  API --> NN["Шағын нейрожелілер<br/>Conv1D · GRU · LSTM · MLP · автоэнкодер"]
  API --> KB["BM25 іздеу<br/>жоба құжаттары + анықтама"]
  Gemini -. "тек нобай" .-> API
  API -. "сатушы растағаннан кейін ғана" .-> DB
```

- Ақша бүтін тиынмен (`*_minor`, KZT) сақталады; қалдықты тек сервер есептейді.
- Әр жабық сұрау пайдаланушыны және нүкте иелігін тексереді: бөтен нүкте 404 қайтарады.
- Жазу идемпотентті және атомарлы; түзету тарихты сақтайды.
- AI кілттері тек серверде (Render Environment), репода тек `.env.example` үлгілері.

### AI модельдері

| Мүмкіндік | Модель / әдіс | Қайда жұмыс істейді | Шектеу |
|---|---|---|---|
| Дауыс → нобай | Gemini 3.5 Flash Lite (аудио → мәтін → JSON нобай) | сервер | жазба тек растаудан кейін |
| Фото → мәтін | Gemini 3.5 Flash Lite (сурет) | сервер | 4 МБ дейін, фото сақталмайды |
| Qadam AI чаты | Gemini 3.5 Flash Lite + сервер фактілері + BM25 RAG | сервер | күніне 60, минутына 8 сұрақ; фактіде жоқ сан → сервер қорытындысы |
| Құжаттар бойынша жауап | BM25 + Gemini | сервер | жауап тек дереккөз сілтемесімен |
| AI кеңес | Gemini 3.5 Flash Lite | сервер | дүкен деректерін көрмейді |
| 7 күндік болжам + аралық (28 күннен) | MLP, шағын нейрожелі (аралық — соңғы 14 күн қатесі) | сервер CPU | синтетикалық дүкендерде аралық 79–85 % қамтыды (мақсат 80 %), нақты дүкенде өлшенбеген; қате өткен аптадан жаман болса — ескертеді ([есеп](docs/ml/range-forecast-report.md)) |
| 7 күндік болжам (112 күннен) | Conv1D нейрожелісі (JSON салмақтары, numpy) | сервер CPU | дерек аз болса — «дерек жеткіліксіз» |
| GRU / LSTM / MLP | рекуррентті желілер, UCI Online Retail ашық деректері | сервер CPU | оқу тәжірибесі, сіздің дүкен емес |
| Аномалиялар | автоэнкодер (UCI) + нүкте ырғағы статистикасы | сервер CPU | |
| Зерттеу болжамы | ridge регрессия (`ridge-lags-v1`) | сервер | 98/144 толық күн керек |
| Қарыз кезегі | ереже (`rules-v1`) | сервер | оқытылған модель емес |
| Себет, қор P50/P90, стресс-тест, баға | шағын нейрожелі, квантиль моделі, есеп | браузер | |
| Ollama Qwen3, Whisper | — | тек локалды нұсқада | хостингте жоқ |

### Локалды іске қосу

Керек: Python 3.12 және [uv](https://docs.astral.sh/uv/), Node.js 22, жеке PostgreSQL 16, Supabase жобасы (кіру үшін), Gemini кілті (міндетті емес: кілтсіз қолмен енгізу жұмыс істейді).

```bash
docker run -d --name qadam-db -e POSTGRES_PASSWORD=qadam -e POSTGRES_DB=qadam -p 5432:5432 postgres:16
```

```bash
cd apps/api
uv sync --locked
cp .env.example .env   # DATABASE_URL, SUPABASE_URL, JWT_ISSUER, ALLOWED_ORIGINS, AI_API_KEY толтырыңыз
uv run alembic upgrade head
uv run python -m app.seed --demo
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

```bash
cd apps/web
npm ci
cp .env.example .env.local   # VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev -- --port 5173 --strictPort
```

Тексерулер: API — `uv run ruff check .`, `uv run pytest` (бөлек `TEST_DATABASE_URL` керек); web — `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`. Толығырақ: [apps/api/README.md](apps/api/README.md), [apps/mobile/README.md](apps/mobile/README.md), [docs/PUBLIC_RELEASE.md](docs/PUBLIC_RELEASE.md).

### Шектеулер (ашық айтамыз)

- 3D карта — сызба: көшелер мен үйлер ойдан жасалған, базар модельдері шартты. MART пен Ауыл Береке мекенжайы 2ГИС бойынша, Қайқарметтің нақты мекенжайы расталмаған. Базарлармен серіктестік жоқ.
- Картада әзірге нақты дүкен жоқ: сатушы өз дүкенін `/seller/catalog` арқылы жариялағанда пайда болады.
- Тегін Render: ұйқыдан кейін бірінші сұрау баяу; Gemini-дің күндік лимиттері бар.
- Дауыспен енгізу бұл шығарылымда нақты телефонда тексерілмеді.
- «Бүгін не істеу керек» тізімі мен болжам аралығы live-да синтетикалық дерекпен тексерілді; нақты дүкен деректерімен әлі емес. «Қарыздағы клиент аты» 50-ден көп клиентте тек хостингтегі сборкада (`build:hosted`) дұрыс шығады.
- Тіркелу поштаны хатпен растамай бірден ашылады (демо үшін ыңғайлы, бірақ поштаның иесі тексерілмейді).
- Flutter APK және «Мал базар» — тест/концепт күйінде.

---

## Русский

**QadamX** — учёт продаж, оплат и долгов для продавцов рынков и небольших магазинов Тараза. Продавец говорит или пишет о продаже на казахском или русском либо фотографирует страницу тетради; AI готовит черновик, а запись сохраняется только после подтверждения продавца. Покупатели находят рынок на 3D-карте Тараза, смотрят витрину магазина и оставляют заявку.

**Сайт:** [qadam-web-ct8e.onrender.com](https://qadam-web-ct8e.onrender.com) · **API:** [health](https://qadam-api-8uv3.onrender.com/api/v1/health), [Swagger](https://qadam-api-8uv3.onrender.com/docs). Бесплатный сервер Render после простоя просыпается до минуты.

### Что умеет

| | Возможность | Где |
|---|---|---|
| 🎙 | Голос или текст → черновик продажи: клиент, сумма, получено, долг | `/seller/sale` |
| 📷 | Фото чека или тетради → текст → черновик (фото не хранится) | `/seller/sale?entry=photo` |
| ✦ | **Чат Qadam AI**: данные точки, справка по сайту, документы проекта (RAG), ваш файл и общие вопросы — с источниками | кнопка AI на каждой странице, `/seller/ai` |
| 💸 | Продажа, частичная оплата, долг, доплата, история, итог дня, напоминание в WhatsApp | `/seller/debts`, `/seller/history`, `/seller/summary` |
| 📋 | **Что сделать сегодня**: до 3 действий (старый долг, готовый текст напоминания, итог дня) по правилам из данных сервера; AI может лишь переписать текст. В демо-режиме списка нет | `/seller` |
| 🗺 | 3D-карта Тараза: день/ночь, три рынка, реальные адреса (2ГИС), карточка и список магазинов | `/`, `/venues` |
| 🏪 | Свой магазин на карте: выбор рынка, описание, каталог (цена, наличие) | `/seller/catalog` |
| 🧠 | Deep learning: прогноз на 7 дней (Conv1D от 112 дней; MLP с диапазоном от 28 дней), сравнение GRU/LSTM/MLP, автоэнкодер, стресс-тест денег, цена без убытка | `/seller/deep-learning` |
| 🇷🇺 | Интерфейс KZ/RU, от телефона 360 px до экрана 1440 px; без WebGL — обычный список | все страницы |

Скриншоты — в казахском разделе выше; на них живой сайт 03.12.2026, в кабинете — QA-данные для проверки, позже удалённые.

### Архитектура

Схема — выше. Коротко:

- Сайт (React 19, TypeScript, Vite, three.js/React Three Fiber) и Flutter-приложение ходят в FastAPI на Render с JWT Supabase.
- FastAPI проверяет пользователя и принадлежность точки; чужая точка отвечает 404.
- Данные — Supabase PostgreSQL, схема `qadam`, деньги в целых тиынах (`*_minor`, KZT), балансы считает сервер.
- Gemini 3.5 Flash Lite делает только черновики и тексты; запись — только после подтверждения продавца.
- Небольшие нейросети (Conv1D, GRU, LSTM, MLP, автоэнкодер) работают на CPU сервера из весов в JSON; поиск по документам — BM25.
- Ключи только в Render Environment, в репозитории — шаблоны `.env.example` без значений.

### AI-модели

| Функция | Модель / метод | Где работает | Ограничение |
|---|---|---|---|
| Голос → черновик | Gemini 3.5 Flash Lite (аудио → текст → JSON-черновик) | сервер | запись только после подтверждения |
| Фото → текст | Gemini 3.5 Flash Lite (изображение) | сервер | до 4 МБ, фото не хранится |
| Чат Qadam AI | Gemini 3.5 Flash Lite + факты сервера + BM25 RAG | сервер | 60 вопросов в день, 8 в минуту; число не из фактов → сводка сервера |
| Ответы по документам | BM25 + Gemini | сервер | ответ только со ссылкой на источник |
| Совет AI | Gemini 3.5 Flash Lite | сервер | не видит данных магазина |
| Прогноз на 7 дней с диапазоном (от 28 дней) | MLP, малая нейросеть (диапазон — ошибка за последние 14 дней) | CPU сервера | на синтетических магазинах диапазон покрыл 79–85 % (цель 80 %), на реальных не измерялось; хуже «повтора прошлой недели» — предупреждает |
| Прогноз на 7 дней (от 112 дней) | нейросеть Conv1D (веса JSON, numpy) | CPU сервера | мало данных → «недостаточно данных» |
| GRU / LSTM / MLP | рекуррентные сети на открытых данных UCI Online Retail | CPU сервера | учебный эксперимент, не ваш магазин |
| Аномалии | автоэнкодер (UCI) + статистика ритма точки | CPU сервера | |
| Исследовательский прогноз | ridge-регрессия (`ridge-lags-v1`) | сервер | нужно 98/144 полных дня |
| Очередь долгов | правило (`rules-v1`) | сервер | не обученная модель |
| Корзина, запас P50/P90, стресс-тест, цена | небольшая нейросеть, квантильная модель, расчёт | браузер | |
| Ollama Qwen3, Whisper | — | только локальная версия | на хостинге нет |

### Локальный запуск

Нужно: Python 3.12 и [uv](https://docs.astral.sh/uv/), Node.js 22, своя PostgreSQL 16, проект Supabase (для входа), ключ Gemini (необязательно: без ключа работает ручной ввод). Команды те же, что в казахском разделе: `docker run … postgres:16`, затем в `apps/api` — `uv sync --locked`, `.env` из `.env.example`, `uv run alembic upgrade head`, `uv run python -m app.seed --demo`, `uv run uvicorn app.main:app --port 8000`; в `apps/web` — `npm ci`, `.env.local` из `.env.example`, `npm run dev -- --port 5173`.

Проверки: API — `uv run ruff check .`, `uv run pytest` (нужна отдельная `TEST_DATABASE_URL`); web — `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`.

### Ограничения

- 3D-карта — схема: улицы и дома условные, модели рынков упрощены. Адреса MART и «Ауыл Береке» — по данным 2ГИС, точный адрес Кайкармета не подтверждён. Партнёрства с рынками нет.
- Реальных магазинов на карте пока нет: магазин появится, когда продавец опубликует его в `/seller/catalog`.
- Бесплатный Render: первый запрос после сна медленный; у Gemini есть дневные лимиты.
- Голосовой ввод в этом выпуске на настоящем телефоне не проверялся.
- Регистрация открывается сразу, без письма-подтверждения (удобно для демо, но владелец почты не проверяется).
- Реальные официальные данные Казахстана (Жамбылская область, stat.gov.kz, розница 2014–2026) лежат в [`docs/real-data/kz`](docs/real-data/kz/README.md); простой сезонный прогноз ошибается на них в среднем на 2,1 % за 24 месяца. Это данные области, а не магазина.
- Список «Что сделать сегодня» и диапазон прогноза проверены на живом стенде на синтетических данных, на данных реального магазина — ещё нет. Имена должников при более чем 50 клиентах корректны только в хостинговой сборке (`build:hosted`).
- Flutter APK и «Мал базар» — в статусе теста/концепта.
- CSV-экспорт «История» и «Мне должны» (на экранах кабинета), карточка «Начало за три шага» на главной кабинета, CI в `.github/workflows/ci.yml` (зелёный: api 1046 тестов с PostgreSQL, web 713, e2e cross-device). Демо-магазин с синтетическими данными: `apps/api/tools/demo_shop.py` (`create`/`remove`), помечен бейджем «синтетические данные».

---

## Команда · Авторы

Qadam жобасын Zhambyl Hub хакатонында алты адамнан тұратын студенттер командасы жасады. Кто сделал проект Qadam: проект Qadam сделала команда из шести студентов на хакатоне Zhambyl Hub (авторы проекта перечислены ниже).

| Участник | Роль |
|---|---|
| Қарабек Дамир ([foxfordkz-cyber](https://github.com/foxfordkz-cyber)) | капитан, backend, выпуск |
| Болат Тәңірберген | Flutter-приложение, главная кабинета |
| Сәбит Абзал | визуал и 3D, главная, слайды |
| Жорабек Бекзат | кабинет продавца, итог дня в WhatsApp, проверка на устройствах |
| Сәрсенбаева Айдана | голосовой ввод, аналитика, помощник |
| Махсут Гүлнур | надёжность кабинета, тесты, казахский текст |

Құжаттар · Документы: [ТЗ](docs/team5/00_PRODUCT_TZ.md) · [Контракт API](docs/team5/02_ARCHITECTURE_API.md) · [Шешімдер / Решения](docs/DECISIONS.md) · [Жағдай / Статус](docs/PROJECT_STATUS.md) · [Жария шығарылым / Публичный выпуск](docs/PUBLIC_RELEASE.md) · [Шығарылымдар тарихы / История выпусков](docs/RELEASE_HISTORY.md) · [AI нұсқаулары / Инструкции AI](AGENTS.md) · [Git ережелері / Правила Git](CONTRIBUTING.md)

<p align="center"><sub>MIT License · Zhambyl Hub · AI for SME & Local Business · 2026</sub></p>
