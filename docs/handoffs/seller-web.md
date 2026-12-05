# Seller web — главная без 3D-точек и прогноз с диапазоном, 2026-12-04

- Главная (`features/explore`): вместо матрицы из точек — `HeroDemo` (фраза → черновик → долг,
  пример помечен), вместо огромных QADAMX — четыре коротких обещания; на телефоне карточка
  помещается в 360 px.
- `GET /lab/deep-learning/range` (`apps/api/tools/range_mlp.py`, MLP на днях точки, от 28 дней,
  диапазон — 80-й процентиль ошибки на последних 14 днях) и панель `RangeForecast` в «Студии
  продаж»/«Эксперименты»; контракт и `generated.ts` обновлены.
- Проверки: API 1032 passed, ruff; web tsc, eslint, prettier, check:api, vitest 706 passed;
  e2e: основной 44, qa 21, assistant 6, cabinet-ai-first 10. Хелпер `navigateSeller` больше не
  закрывает уже открытое меню «Ещё»; замер касаний в analytics ждёт конца анимаций.
- Ограничения: диапазон на малой истории широкий; живая проверка нового эндпоинта — после деплоя.

# Seller web — карта, витрины, фото чека, чат и проверка выпуска, 2026-12-03 (вечер)

Ветка `integrate/local-features` → `release/public` (`foxfordkz-cyber/qadamx-taraz`) и
`bekzatwr/qadamx` (`release/public`, `main`). Коммиты: `351543a1` 3D-карта Тараза, `5e6e7a24`
реальные площадки и витрины, `6eb59354` фото чека → текст продажи, `ddbecf81` чат в узком
экране и сброс при смене точки, затем язык чата, README и документы.

## Сделано

- `features/explore`: `TarazMap`, `TarazMapScene`, `tarazLayout`, страница `/venues`; карточка
  площадки с реальным адресом (2ГИС), числом магазинов и ссылкой; без WebGL — список.
- `features/seller/storefront`: панель витрины (рынок, описание, опубликовать/скрыть) и
  редактор каталога (цена в тенге → тиыны, наличие, удаление). API: `GET/PUT …/storefront`,
  `PUT/DELETE …/catalog/{item_id}` (`apps/api/app/storefront_*`).
- `features/voice/PhotoToText`: кнопка «Фото чека или тетради» на `/seller/sale` (только live),
  сжатие до 1600 px, `POST /lab/photo-text`, текст в поле, запись только после подтверждения.
- `features/assistant`: чат (`POST /chat`) в дровере главной, плавающей кнопке и `/seller/ai`;
  глобальный `.sr-only` (скрытый input файла раньше расширял дровер на 190 px), сетка чата
  `minmax(0,1fr)`, смена точки очищает диалог и отбрасывает поздний ответ; язык ответа
  определяется по словам вопроса (казахское имя в русской фразе больше не делает ответ KZ).
- `app/motion.css`: каждый раздел меню кабинета открывается одинаково — блоки страницы
  поднимаются по очереди, строки списков и таблиц следуют, ссылки и карточки реагируют на
  указатель; только токены, при `prefers-reduced-motion` движения нет.
- `assistant/ai-hub.css`: сетка `/seller/ai` больше не шире экрана 360 px (было 454 px).
- RAG чата: README двуязычный, `knowledge.py` берёт казахский или русский раздел по языку
  вопроса плюс общие разделы (команда, авторы).
- e2e: `cabinet-ai-first.spec.ts` переведён на `/chat` (+ сценарий смены точки),
  `assistant.spec.ts` и `public-design.spec.ts` обновлены под новые элементы, `seller.spec.ts`
  проверяет переполнение и на `/seller/analytics`, `/seller/ai`.

## Проверки

- API: `ruff check`, `ruff format --check`, `pytest` на локальной PostgreSQL — 1029 passed.
- Web: `tsc -b`, `eslint . --max-warnings 0`, `check:api`, `vitest` 704 (703 в общем прогоне +
  `qa-customers-regression` отдельно: в общем прогоне под нагрузкой один тест падает по
  таймингу, отдельно 33/33). Playwright (Chromium из `/opt/pw-browsers`) со слоем анимаций:
  основной конфиг 43 + 1, `qa` 20 + 1, `assistant` 6, `cabinet-ai-first` 10 — по одному тесту
  (`analytics` 390 px и `seller` 1440 px) упали под нагрузкой и прошли отдельно (3/3 и 1/1).
- Live API (QA-аккаунты A/B): продажа 4200/2200 → долг 2000, переплата 409, доплата 500 →
  4200/2700/1500, лаборатория и исследование 200, витрина/каталог/фото/чат 200, изоляция B → A
  404 на всех проверенных GET/POST/PUT/DELETE.
- Чат, 40 живых вопросов RU/KZ: 5 ошибок и 2 неполных ответа в первом прогоне; после правок
  (язык, README в RAG, витрина, файлы) 6 вопросов заданы повторно — все верны. Подробно —
  `docs/PUBLIC_RELEASE.md`.

## Ограничения

- Голос на настоящем телефоне не проверялся. Лимиты Gemini и чата — в памяти процесса API.
- Карта — схема; реальных магазинов на карте нет, пока продавцы их не опубликуют.

## Следующий шаг

Rewrite `/*` и автоподтверждение email уже работают (прямые ссылки 200, триггер
`qadam_auto_confirm_email`). Осталось владельцу: Site URL в Supabase Auth, ротация пароля БД и
ключа Gemini, сделать `bekzatwr/qadamx` приватным, перенести 11 тегов, проверить голос на
телефоне.

# Seller web — публичный релиз QadamX: слияние локальных функций, 2026-12-03

Ветка `integrate/local-features` → `release/public`. Слиты `feature/qadam-cross-device-readiness`
(65638fb) и hosted-изменения. Сделано: hosted-лаборатория `/lab/*` (малые модели на Python +
Gemini вместо Ollama/Whisper), `shared/lab.ts` (статус модели, лимит, тексты RU/KZ),
`LabAdvice`, перевод `Sale`/`NeuralLab`/`CourseworkLab`/`ShopStudio`/`WeekForecast` на `/lab/*`,
снят флаг `VITE_LOCAL_AI`; CSS лаборатории переведён на токены; миграция 0010 применена к
Supabase `qadam-public`. Проверки: API pytest 1004 passed + ruff; web tsc, eslint, prettier,
vitest 690 passed, check:api, Playwright e2e 44 passed (демо, заглушки API). Живая проверка —
см. `docs/PUBLIC_RELEASE.md`. Ограничения: лимит Gemini в памяти процесса; голос на телефоне
не проверен. Следующий шаг: живая проверка после деплоя, правило Rewrite `/*` в Render.

# Seller web — главная кабинета и помощник, 2026-10-18

Ветка `feature/cabinet-ai-first`, [PR #88](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/88).
Проверенный source с галереей: **ca55c6ece79fdcd68210be7b3e89bb0a344804f9**.
База `origin/main`: `b0f0ea010bcab498cf7cc5e0e6c449a6bdbcf17d`;
повторно сверена с GitHub перед передачей. Компонент Айданы взят из
[PR #87](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/87), включая
`61c4bb9de8cf974117f3f1520a01430a9919d7d2`, обычным merge с сохранением истории.
Порядок интеграции: #87, затем #88. Изменения #87 не являются второй реализацией
помощника в #88. Main, Pages, Render, Supabase, memberships и БД этой работой не менялись.
Это web-код; новый Flutter APK в этом этапе не собирался.

## Что изменилось

- `/seller`: «Скажите о продаже» переводит в существующий `/seller/sale?entry=voice`
  и фокусирует кнопку записи; если запись недоступна — текстовый ввод. Микрофон
  и отправка AI автоматически не запускаются. «Спросите Qadam» открывает общий
  `AssistantCard` из #87: панель справа на desktop, весь экран на телефоне.
- Три показателя приходят из существующего summary: продажи и поступления за
  сегодня, общий долг за все даты. Демо показывает прочерки и пояснение, ошибка
  не превращается в ноль. Ниже — первые три неоплаченные продажи в серверном
  порядке, а не рейтинг должников. Ошибка загрузки имён не скрывает суммы.
- Основное меню: Главная, Продажа, Мне должны, Аналитика, Заявки. В «Ещё» сохранены
  Клиенты, Каталог, История и Итог дня. Все прежние маршруты доступны.
- Аналитика сохраняет принятую в #87 встроенную сводку помощника и её период
  7/30 дней; главная использует период 7 дней. Формат панели описывает главную,
  а не замену встроенной аналитической сводки.
- RU/KZ, 390/1440 px, 360 px и увеличенный текст. Исправлены Tab-цикл общего
  Dialog и переносы KZ; сохранены Escape, возврат фокуса, прокрутка и большие
  области нажатия. Изменение Dialog необходимо для доступности новой панели.

Основные файлы: `apps/web/src/features/seller/Dashboard.tsx`, `dashboard.css`,
`apps/web/src/app/layout.tsx`, `seller-navigation.css`, `pages.tsx`,
`apps/web/src/shared/ui/index.tsx`, словари RU/KZ. В `features/voice` добавлены
только id существующей кнопки и фокус при входе; денежная форма не переписана.
Auth, gateway, idempotency и recovery не изменены. Независимое локальное review
интеграционного diff блокирующих замечаний не нашло.

## Контракт и включение

- Существующие `GET /businesses/{id}/summary`, `GET /businesses/{id}/operations`
  с `outstanding_only=true` и хук имён клиентов используются без новых маршрутов.
  Дату и суммы определяет сервер; dashboard ничего не записывает.
- `POST /businesses/{id}/assistant` — только после явного вопроса, через #87 и
  [ASSISTANT_API.md](../../packages/contracts/ASSISTANT_API.md). Открытие панели
  не делает платный вызов. Подсказки, источник AI/fallback и копирование
  напоминания сохраняют поведение компонента Айданы; внешней отправки нет.
- `VITE_ASSISTANT_ENABLED` по умолчанию **false**. Для отдельной согласованной
  сборки с API 0.7.0 использовать `true`; build-флаг требует пересборки.
  `ASSISTANT_DISABLED` скрывает кнопку, сохраняя понятное сообщение уже открытой
  панели. Смена языка не возвращает форму после такого ответа.
- Признак недоступности хранится в текущем экземпляре Dashboard, не глобально:
  переход на другой маршрут и обратно, reload или новая точка разрешают новое
  открытие без автоматического запроса. Смена точки/пользователя пересоздаёт
  dashboard, закрытие/смена языка отменяет запрос; старый ответ не появляется.
- Постоянные адреса остаются прежними: web `https://qadamx-taraz.pages.dev`,
  API `https://qadamx-taraz.onrender.com/api/v1`; Supabase — общий проект.
  Для выпуска использовать действующую публичную конфигурацию и `npm run build:hosted`.
  Обычные локальные build ниже проверяют компиляцию, не подтверждают hosted deploy.

## Проверки именно этой ветки

Среда: Windows, Node 24.14.1, Chromium Playwright; один worker. HTTP и Supabase
в browser-тестах синтетические, настоящие React/SDK/transport. Никаких живых
финансовых записей, писем регистрации, внешних заявок или платных AI-вызовов.

| Проверка | Результат |
|---|---|
| `npm run check:api`, `npm run typecheck`, `npm run lint` | PASS |
| Prettier изменённых файлов, `git diff --check` | PASS |
| `npm run build` с `VITE_ASSISTANT_ENABLED=true` и `false` | Обе PASS; предупреждения о крупных chunks и пустом auth chunk сохранены |
| Полный Vitest, 1 worker, `--testTimeout=15000` | 509 тестов PASS; 4 теста заблокированы timeout существующего `beforeAll` при импорте Three.js, общий exit 1 |
| Отдельный `mal-bazar.test.tsx`, `--hookTimeout=60000` | 4/4 PASS; всего 513 тестов покрыты двумя прогонами, не одним полностью зелёным запуском |
| `cabinet-ai-first.playwright.config.ts`, enabled / disabled | 10/10 и 1/1 PASS |
| Повтор четырёх визуальных RU/KZ сценариев после уточнения границы нижнего меню | 4/4 PASS; это подмножество предыдущих десяти |
| `qa.playwright.config.ts` | 21/21 PASS: A/B, reload, смена точки, logout, ошибки клиента и навигация |
| `auth-onboarding.playwright.config.ts` | 25/25 PASS: callback, регистрация/resend, zero-membership, поздний ответ и изоляция |
| `seller-sidebar.spec.ts` | 4/4 PASS: низкий экран, 125/150% viewport, мобильное закрытие/прокрутка |

Первый seller-прогон остановился на устаревшем количестве областей нажатия:
теперь пять основных ссылок, «Ещё» и два языка — восемь. Ожидание обновлено,
проверка минимального размера 44 px сохранена; полный набор 21/21 повторён.
Sidebar-тест теперь раскрывает вторичную группу и проверяет её последний пункт.
Полный Vitest повторно целиком после устранённого timeout не запускался.

[Галерея: 11 снимков и воспроизводимые команды](../screenshots/cabinet-ai-first/README.md).
Снимки содержат только явно описанную синтетическую фикстуру. Проверка 200%
использует CSS reflow браузера и не объявляется системным масштабом Android.
Локальные JSON-отчёты и stdout лежат в игнорируемых `tmp/`, `apps/web/e2e/tmp/`
и `apps/web/tmp/`; сырые трассы с токенами в Git не включены.

## Что ещё не принято

Live-помощник, его качество, реальный микрофон и физический телефон не проверены.
Капитан сообщил о production API 0.7.0 и health=200; этот handoff не выдаёт это
за собственную новую проверку deployment. Frontend этой ветки не опубликован.

Пользователь подтвердил общий AI-бюджет **$20**. Действующий локальный журнал
`tmp/openai-drafts-live-budget.json` в доступных checkout не найден. Исторические
$1.85 резерва и $18.15 остатка из передачи 17 октября не считаются актуальным
балансом и не равны подтверждённому расходу. Новый журнал с нулевыми расходами
не создан, резерв $0.05 не записан, контрольный AI-запрос не выполнялся.
Владелец backend должен предоставить действующий журнал; затем сохранить прежние
записи и зарезервировать $0.05 перед единственным отдельно согласованным запросом.

Следующий шаг капитана: review #87/#88, интеграционная сборка с действующей
публичной конфигурацией и согласованным флагом; после разрешённого deployment —
проверка живой сессии/точек и телефона. Откат UI: выключить build-флаг и
пересобрать либо вернуть прежний одобренный web bundle; БД не затрагивается.
Оставленный открытым инцидент `recording.webm` этим этапом не закрывается.

---

# Historical Seller web — PR43 Cloudflare callback, 2026-10-17

## Integrator update — live Pages acceptance

Published source `818bb25`, deployment `51e0a264-e0e7-4635-9b26-e02c6587badd`.
The original ff89693 ZIP had a verified Cloudflare 308 callback redirect; the
explicit rewrites were removed while retaining callback security headers.
The captain completed the real email flow; the agent verified the new account's
zero-membership screen and reload, then the existing ordinary account with six
businesses and reload. Exact Pages callback added; previous URLs retained.
Main 672731a and PR43 head 2b3c374 are preserved in `fix/registration-pages-routing`.
Do not publish the original ff89693 ZIP again or merge PR43 without 818bb25.
[Deployment, evidence limits and rollback](../REGISTRATION_PAGES_LIVE_20261017.md).
Render, DB schema/data, memberships and AI settings unchanged by this task.
Earlier sections below describe preparation before this verified release.

Продолжена существующая ветка #43. Исходный handoff сохранён `ad30329`, затем
обычный merge `origin/main` **86ca9af15017b163a9e47335c68eee46ac2fafde**:
**4ed9fd4835900576d72e2870393a9820802f65ab**. Затем main обновился до
**8fa0029a847895a2b968592fb6ab5b8cc39ee0a1**, обычный merge:
**6529e71f1110a94fe6a5faa3b7bd9207c9a23966**. Перед передачей получен новый main
**f023aae85d0c817dece9a0dbc542e55049254e33**, третий обычный merge и итоговый source:
**ff896931042eac106bb9cba0f1d5a4d7467d295f**. Без force push и второго Auth.
InquiryForm #71, все features, API/Flutter и OpenAPI/examples/generated.ts совпадают
с актуальным main. Новые заголовки страниц и health stage сохранены.
**ZIP 67eb828 и 6529e71 не публиковать.** Новый кандидат — `qadam-pr43-cloudflare-ff89693.zip`.

Один фиксированный callback `https://qadamx-taraz.pages.dev/auth/callback`,
строгий origin guard, hosted build с сохранённым ids=true, SPA callback rules.
Валидный `/me` без точек показывает email, объяснение и RU/KZ обновление доступа;
никаких owner/demo memberships. Recovery/история/финансы/дизайн сохранены.

[Полный пакет интегратора: конфигурация, SHA256, проверки, реальные ограничения
и протокол email-приёмки](../REGISTRATION_CLOUDFLARE_HANDOFF.md).
Browser synthetic: Cloudflare **6/6**, Auth **25/25**, Recovery **5/5**,
history/ids **6/6**, Seller/Auth QA **21/21**. После последнего merge повторены все
эти browser-наборы; полный Vitest **483/483**, 35 файлов.
TypeScript/lint/check:api/format/build PASS.
Настоящие публичные endpoints/CORS/email settings проверены read-only;
Redirect URLs не раскрываются этим API. Капитану передан точный URL с требованием
сохранить прежние адреса. Mobile `@bltangenss` принял оба native URI и владельцев:
[ответ](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/43#issuecomment-6236483616).
Согласование внесено в общий контракт; native handler/allowlist ещё не приняты.

**Живое письмо → callback → session → /me ещё NOT RUN.** Пользователь готов
проверить после публикации ZIP и подтверждения Supabase allowlist. Архив готов,
но deploy/admin-доступа в этой сессии нет. PR остаётся Draft. Отдельный password
login после письма не засчитывается. Следующие записи — сохранённая история.

---

# Historical Seller web — PR43 callback implementation, 2026-10-17

## Joint frontend release checkpoint — 2026-10-17

Local documentation checkpoint only; no new commit/push/deployment. The exact
published PR43 head remains `6ce3d29bf16d33f57b1d9dbf5c0bf1c4fcce7464`.
Main, Vercel, Render, Supabase and production environment variables were not changed.
Backend rollout belongs to the integration agent.

One consolidated handoff was posted and read back successfully in
[backend PR61](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/61#issuecomment-6234533149),
addressed to `@foxfordkz-cyber`. It contains exact published SHAs, checks, limitations,
dependencies, activation/rollback order and manual registration/iPhone procedures.

| PR | Published head, verified through GitHub API and local HEAD |
|---|---|
| 43 | `6ce3d29bf16d33f57b1d9dbf5c0bf1c4fcce7464` |
| 65 | `559b4d0e36d60e8cadda46118f8dad1f057c2cab` |
| 66 | `a964646f0ad1628f32d941e0d6e340bcfd6caff3` |
| 67 | `8da93dc48ff998230212be4f31c32944a173f53b` |

Each SHA has a successful Vercel commit status and Preview Comments check. These
are published Preview candidates, not a claim about production's runtime SHA.

**PR43 live attempt remains blocked.** The operator reported `You Need Access`:
the protected Vercel deployment requires team-owner approval even though the
operator is signed into Vercel. Qadam has not loaded in that attempt; callback,
session and authenticated `/me` therefore remain unverified. No account details
or email URLs were saved. Prior email delivery plus separate password login
does not satisfy this gate. No new real signup/email was sent by the agent.

Exact registration URL:
`https://qadamx-taraz-git-integration-seller-registrat-7d21c0-p-it-chers.vercel.app/register`.
Its callback is the same origin with `/auth/callback`. Fresh read-only checks:
both routes redirect anonymous requests to Vercel SSO; Preview OPTIONS `/me`
returns 200 with the exact Allow-Origin, anonymous GET returns 401 with that
origin. After the owner approves access, first load the Qadam form, then use a
fresh agreed test address and the latest email in that same browser/profile.
Record direct callback, one PKCE exchange, authenticated `/me`, correct empty
business state or own cabinet, reload and logout before any separate password
login. Expired/reused/other-browser links remain separate live gates.

**PR65 stays disabled.** Default flag and `.env.example` are false; administrative
production env was not inspected or changed. The live Render OpenAPI still lists
customer parameters `id/q/limit/cursor`, without `ids`. PR65 depends on PR63
`ae593c15408b05b2d32342900c3ed018739d1565`. Backend PR61 head
`735145e15d13b7b7bc7022dc79dff2700fb65116` documents application candidate
`f6b3a9a94d8bf1c982344c05e0203dcb5bc6b8b5`, not a completed rollout.
Integrator must confirm deployed SHA and live ids/isolation before a separately
enabled test build and the live names/reload/filter/business/user checks. The
build-time production flag stays off until those pass. Disable/rebuild frontend
before any rollback to a backend that ignores ids.

**PR66 physical incident remains open.** Short operator sequence is in the
consolidated handoff: identify iPhone/iOS/browser/URL/SHA; Safari then original
in-app browser; menu/close/underlying button/RU-KZ/manual text; permission denial
and explicit retry; record/stop/play/pause/delete and separate cancel; reload.
No AI submission or monetary confirmation is needed. Device-specific morning
cause and actual iPhone recording are not proven by desktop tests.

**PR67 review requested, not received at publication of this handoff.**
[Abzal @ab0ka](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/67#issuecomment-6234471380)
was asked to review the exact SHA and pinned before/after gallery.
[Bekzat @bekzatwr](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/67#issuecomment-6234472094)
received a separate date-formatting coordination request and the shared Dialog
review dependency. `shared/format.ts` was not changed; its future move does not
block the remaining fixes. Earlier PR55 approval is not PR67 approval.

Fresh targeted checks (Node22.19.0, installed dependencies; synthetic Auth/API):
- PR43 `registration-preview.playwright.config.ts`: **6/6 PASS**.
- PR65 `ledger-reading.playwright.config.ts`: **6/6 PASS**; Vitest
  `ledger-reading.test.tsx` + `customer-ids-contract.test.ts`: **32/32 PASS**.
- PR66 `ios-compatibility.playwright.config.ts --project=desktop-chromium`:
  first parallel run **2/3**, timing out before the login form; separate full
  rerun **3/3 PASS**. The timeout's cause is not established; no test or app code
  was changed to obtain the second result.
- PR67 `analytics.playwright.config.ts analytics-compact.spec.ts`: **3/3 PASS**.
All Playwright runs used `--trace off`, retries=0, local isolated servers. Initial
sandbox launches failed before tests because esbuild could not read a parent
directory; authorized execution outside that sandbox resolved startup. These
results do not replace live email, deployed ids or physical iPhone acceptance.
Full historical unit/build/lint results below were not rerun as part of this
checkpoint. Next work requires owner-approved Preview access, integrator rollout,
physical device results and the reviewers' actual replies.

---

## Registration audit after the captain's real-email attempt

The captain received the confirmation email, encountered Vercel Authentication
after following its link, signed into Vercel through Google, and subsequently
logged into Qadam separately with email/password. The supplied Preview screenshot
shows the expected empty-business cabinet. **This is not a passed email callback.**
No screenshot, email address, password, code or token is published in this change.

Read-only checks: the exact Preview `/register` and `/auth/callback` both return
302 to `vercel.com/sso-api` without an access cookie. Preview CORS was separately
rechecked after the captain's configuration update: OPTIONS `/me` is 200 with
the exact Preview Allow-Origin; anonymous GET `/me` is 401 with that Allow-Origin.
The older CORS 400 reports below are historical.

Updated the waiting-for-email instructions in RU/KZ: open the latest email in the
original browser/device. Only the approved PR43 Preview build also explains that
the browser must already have Vercel access. Production does not show that notice.
No changes to callback exchange, Auth/session guards, memberships, recovery or money.

The Preview acceptance suite now validates the actual SDK verifier against the
signup/resend SHA-256 challenge and covers a synthetic access interstitial returning
with/without the callback code plus a fresh browser without the verifier. With the
code and original browser state, callback → session → `/me: businesses=[]` succeeds;
without either, it offers recovery and does not claim successful authentication.
The interstitial is an isolated model, **not** a test of Vercel's own SSO service.
The first interstitial fixture used HTTP302, whose redirect hop bypassed the
per-page mock and failed on an unresolvable `.example.test` host; it was replaced
with intercepted browser navigation. The test browser additionally blocks external
DNS resolution so an unhandled hop cannot reach a public service.

Validation of this continuation: **413/413 Vitest**, **25/25 existing Auth E2E**
and **6/6 Preview E2E** passed. Exact SHA is recorded in the PR. TypeScript, lint,
contract, format and local production/Preview builds passed. There are still inherited
3D bundle size warnings. No real emails/accounts were created by the agent.

Synthetic Preview screenshots: [KZ at 360 px](../qa/registration-preview/confirmation-kk-360.png),
[KZ at 1440 px](../qa/registration-preview/confirmation-kk-1440.png).

Next live attempt: finish Vercel access at the exact approved branch origin first,
then use a separately agreed fresh test address and open its email in that same
browser/device. The already confirmed account is not registered again. Record
direct return, actual session and `/me`, reload/logout separately from manual login.
Do not disable deployment protection, change Site URL, or grant demo membership.

---

Previous implementation snapshot (`70a088c`):

Latest continuation: captain approved the exact PR43 Preview callback. Vite scopes
it to `VERCEL_ENV=preview` plus this exact registration branch; production keeps
its callback. Signup/resend are blocked on another deployed origin, including at
the provider boundary. RU/KZ guidance points to the agreed branch Preview.
No new Auth client, endpoints or membership provisioning.

Validation: 413 unit/component, 25 existing Auth E2E, 3 isolated Preview E2E,
typecheck/lint/contract/format/build. Preview tests cover the compiled bundle,
same-origin synthetic confirmation, SDK session, empty `/me`, reload/logout and
360/1440 layouts. They do not prove real email delivery.

Captain confirmed saved production URLs, but explicitly says Preview allowlist,
Vercel access and backend CORS are still being prepared. Our Preview OPTIONS
received 400, while production received 200. No live signup or mail was sent.
Exact setup and acceptance steps: [updated review](../REGISTRATION_CALLBACK_REVIEW.md).
Continue this same Draft PR43; main/deploy/production and Auth settings unchanged.

---

Previous implementation snapshot (`9227f6f`):

Continued the existing `integration/seller-registration-deploy-review` / Draft
[PR #43](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/43), with no duplicate
branch or PR. Merged current main `ad63a00` into this branch only: merge
`36b9c72b123dec0ca6969bbfd71ea42b5a1818e3`. Both historical documentation sections
were preserved. Customers/recovery and Abzal's presentation match that main exactly.

Implemented the agreed PKCE callback in the existing AuthProvider/router: fixed
email redirect, URL cleanup, one exchange across remounts, session/generation
guards, validated `/me`, RU/KZ errors and explicit resend. A late exchange HTTP
response is rejected before the SDK saves it if a newer login/logout superseded
the attempt. No second client, membership provisioning or automatic Demo.

[Current implementation, verification and outstanding live acceptance](../REGISTRATION_CALLBACK_REVIEW.md).
Final isolated checks: **400/400** unit/component (26 files), **25/25** Auth/
Registration/Callback browser, **5/5** Recovery browser, **21/21** Seller/Auth QA. TypeScript, lint,
check:api, configured production build, formatting and diff checks PASS.
Earlier reports below describe their historical revisions, not this callback.
The agreed callback is **not** evidence that the Supabase allowlist was changed.
Captain approved training point `2c234f1c-2c79-5e3a-ab77-042e3da4dafa`; before
any future write it must still be present in A's actual `/me`. No live accounts,
customers, emails or financial records were created in this continuation.

Main, deployment branches, running services and Supabase settings were not changed.
Fresh authenticated acceptance is pending usable A/B browser access; the new email
flow also needs the captain's test mailbox and applied allowlist confirmation.

---

# Historical Seller web — Registration on deploy-062, 2026-10-17

Worktree `work/qadam-registration-deploy-review`, branch
`integration/seller-registration-deploy-review`, base deploy-062
**9845b91b64d388c54312d2a8a75000218c7774af**. Main has the same base at task start.
Selected 12 Registration source/test files from PR #31
**6f808677c067cc00fb6b6b9eb26384f68c3d1e38**, without a merge. PR #31 and Recovery
PR #42 remain independent and unchanged. No Recovery coordinator was imported.

Implemented `/register`, existing AuthProvider signUp/resend, neutral confirmation
waiting, validation, synchronous duplicate-submit protection, service quota/error
messages, RU/KZ. Credentials stay in memory; waiting marker has no identity data.
Login/logout/session persistence and the existing session-generation guards remain.
`/me` alone grants memberships; empty list shows waiting + explicit Refresh,
API failures stay errors, no automatic Demo/provisioning or foreign-point access.

New safe public URL diagnosis refuses malformed/service URLs before SDK creation,
without repairing the destination or exposing its value. New integration tests
cover wrong Project URL and missing API/network/401/403/404/500/malformed `/me`.
Existing customer, financial, Voice, Analytics/public modules and API 0.6.2 are
unchanged. No Backend, generated, package/lock, styles, Flutter or 3D edits.

[Full changed-file list, diagnosis, commands, live gates](../SELLER_REGISTRATION_DEPLOY_REVIEW.md).
The old audit and earlier snapshots below remain historical.

Own checks: npm ci/check:api/typecheck/lint/build/format:check PASS; full serial
unit/component **311/311 in 20 files**, strict microphone **35/35**.
Browser verification PASS: Auth/Registration **17/17**, Customer/Auth/Seller QA
**21/21**, financial retry/Analytics **1/1**, microphone **18/18**,
Analytics/Seller/public **24/24**. Synthetic SDK/HTTP/audio only; suites overlap.
Ignored logs: `apps/web/test-results/registration-deploy`; screenshots stay in
test result folders. Two visually reviewed 360/1440 PNGs were copied to
`docs/qa/registration-deploy` for this PR; the designer's gallery is unchanged.

Own read-only production evidence: `/login`, health and OpenAPI 200/API0.6.2;
anonymous `/me` 401 AUTH_REQUIRED; CORS preflight for the permanent origin 200
with Authorization allowed. Published entry JS contains expected team Supabase
and Render API URLs. Public Auth settings allow signup and require email
confirmation. These are not authenticated login/DB/email acceptance.

**Blocked:** exact callback route/HTTPS URL/allowlist/flow/destination, provider
email settings/quota and agreed test account/environment. Existing proposals are
not approvals. `detectSessionInUrl:false` remains; no callback/token exchange or
real emails. The user's local `otp_expired` and Dashboard failure cannot be given
a definitive cause without sanitized incident evidence. No personal Supabase is
connected to the team API. No live writes, paid AI, physical Android, manual
deployment, service restart or Supabase settings changes.

Verified code **44aaed4fd01284b1115ce8cbb680686260931746** was pushed to the own
branch and local/remote HEAD matched. All requested local gates are complete;
later commits only record verification/publication. Published
[Draft PR #43](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/43), base
`deploy-062`, head `integration/seller-registration-deploy-review`. Acceptance
report commit **8c940f3ea32b1324c7b8daf07ff45a4f1e8d8fdb** was pushed, local/remote
matched, fetch and own pull --ff-only succeeded. This following docs-only commit
records the PR link. Callback/test-environment questions are addressed to the
captain/backend in the PR; no answer is assumed. Next: captain review and separate
callback/live acceptance approval. PR #31/#42 remain unchanged. No merge occurred.
Current exact SHA: `git log -1 --format=%H`; do not merge/deploy from these instructions.

---
# Seller web — Analytics readability, 2026-10-17

Отдельная ветка `feature/seller-analytics-readability` от актуального main,
обновлённая до **6e8bd1b8bbffd8437918dfa2b461d85f49f19b5a**. Шесть KPI, сводка
по API с разделением периода/текущего долга, подписи и выбор на графиках,
переходы к истории/долгам, новая продажа из пустого периода, RU/KZ и мобильные
состояния. Backend/контракт/общий UI/финансовая логика/Customers не менялись.

[Состав, проверки, ограничения и отсутствие новых backend-зависимостей](../SELLER_ANALYTICS_READABILITY.md).
[Снимки до/после](../screenshots/analytics-readability/README.md).
Оформление передано на согласование Абзалу через капитана; ответа пока нет.
Передача — отдельный Draft PR, main/deploy не переключались.

Ниже сохранены предыдущие передачи без изменений.

# Seller web — Customer Recovery verification, 2026-10-17

Branch **fix/seller-customer-recovery-safe**, existing separate worktree
`work/qadam-customer-recovery-safe`. Saved checkpoint
**25525053b7e4ac0fe20f5280d1a9a9053dd2e57a** was clean and matched origin.
Fetch/prune and pull --ff-only succeeded. Authorized main synchronization:
**9845b91b64d388c54312d2a8a75000218c7774af** → merge
**0aa8561dffae12021339132370adaa9a54bc03f5**, no conflicts. Only two captain
Markdown files arrived; all saved Recovery application/tests remain unchanged.
Current exact HEAD: `git log -1 --format=%H`.

The late K1 callback cannot delete pending K2: the shared coordinator uses Web
Locks, key+bodyHash compare-and-clear and current mounted owner/session epoch /
user/business/API guards. Customers and CustomerPicker share the intent, while
unrelated forms retain their own inputs. Unknown/not_observed/503/409 keep the
original key. Retry is explicit with the same canonical body; reload performs
GET only. LocalStorage contains only the marker's key/hash. Unknown-origin legacy
records remain blocked without migration. Missing Web Locks/storage blocks
creation. No keyless fallback or new key bypass is implemented.

Full review covered coordinator lifecycle, gateway/bindings, RU/KZ and regression
coverage. Captain assertions are unchanged; the original RED reproduction is
recorded in the earlier checkpoint. No new code defect was found on resumption.
AuthProvider, Backend, OpenAPI/generated, Voice, financial/public modules,
Flutter, 3D, dependencies and tracked screenshots match main.

## Own resumed checks

Commands run from `apps/web` with Node 24.21.0/npm 11.19.0:

| Check | Result |
|---|---|
| npm ci | PASS; package/lock unchanged |
| npm run check:api / typecheck / lint / build / format:check | PASS |
| npm test -- --no-file-parallelism | **311/311**, 21 files |
| npx vitest run src/test/recovery-late-review.test.tsx | **1/1**, original captain case |
| npx vitest run --config vitest.microphone.config.ts | **35/35** |
| Playwright customer-recovery | **5/5** |
| Playwright qa | **21/21** |
| Playwright voice-integration | **1/1** |
| Playwright auth-onboarding | **7/7** |
| Playwright microphone | **18/18** |
| Playwright analytics (Seller/Analytics/public) | **24/24** |
| git diff --check and forbidden-path diff | PASS / empty |

All browser commands use `npx.cmd playwright test --config e2e/<suite>.playwright.config.ts --trace off`.
Analytics screenshots use `QADAM_SCREENSHOT_ROOT=./test-results/recovery-screenshots`;
tracked screenshots are preserved. Logs: `apps/web/test-results/recovery-resume`.
Suites overlap: captain case is in 311; strict microphone 27 overlap default; the
QA and Analytics configs repeat 8 Seller cases. Do not sum these as unique tests.
HTTP/SDK/audio fixtures are synthetic; native Web Locks run in real Chromium tabs.
No live Supabase/DB, paid AI, real email or physical Android acceptance is claimed.

## Scope, limits and next step

[Architecture, all 24 changed files, exact run commands, review and limits](../SELLER_CUSTOMER_RECOVERY_SAFE.md).
[Checkpoint continuation and historical evidence](../SELLER_RECOVERY_CHECKPOINT.md).
[17-step operator-ready rehearsal](../qa/SELLER_FINAL_DEMO_REHEARSAL.md).
Existing routes, customer search/selection, RU/KZ and API 0.6.2 are retained.
Three inherited dev audit findings (1 moderate/2 critical) and large 3D bundle warning
remain; no forced package upgrade. Fresh live rehearsal needs reviewed deployment,
approved training accounts/writes and separate AI/device/speaker permissions.

PR #41 (`feature/sale-debts-polish:7d84cb6`, base deploy-062) has overlapping
Customers presentation/test/docs edits. It was inspected, not merged or changed.
Preserve both presentation and recovery when captain later integrates them.
Registration [Draft PR #31](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/31)
remains separate at **6f808677c067cc00fb6b6b9eb26384f68c3d1e38**, base
`integration/voice-preview-061`, unchanged by this resumed task. Its callback URL,
Supabase allowlist, confirmation mechanism and live email acceptance remain blocked.
No main/deploy/other branch, backend configuration, migration or working service
was modified. Recovery is published as [Draft PR #42](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/42),
base `main`, head `fix/seller-customer-recovery-safe`. Verification report commit
**14f5ad8129605f47f65967603401c5c3cd17851f** was pushed successfully; local and
remote HEAD matched. This following documentation-only commit records the PR link;
the PR head and `git log -1 --format=%H` identify its current revision.
GitHub confirmed PR #42 is Draft, not merged and conflict-free against main
`9845b91b64d388c54312d2a8a75000218c7774af`. At revision
`61044473a2be3026294c2d17f3d5f26ff1f39f28`, the automatic Vercel status and
Preview Comments check both succeeded. No manual deployment or live browser
acceptance was performed; preview success is not proof of Auth/DB acceptance.
Next: captain review, integration/deployment in a separate authorized task, then
the gated live rehearsal. Do not merge old PRs again or clear pending markers.

The Registration/design/Analytics sections below are historical snapshots.

---
# Seller web — Registration readiness / Android preparation

2026-10-16. Branch `feature/seller-registration-onboarding`, separate worktree
`work/qadam-seller-registration`. User/captain approved base
`origin/integration/voice-preview-061:0737439915c17e8d8f20cddcbe9e75bebede9b46`.
No merge of PR #14/#23/#28; Backend, API 0.6.1/OpenAPI/generated, financial logic,
Voice implementation, public storefront and shared styles/components unchanged.

**Registration remains Blocked on onboarding approval.** Base approval is not
approval of signup/provisioning/callback policy. Existing Login is functional;
fixed synchronous double submit, disabled Demo while login is pending, corrected
exact RU/KZ Demo labels. Zero-membership UI now explains unavailable creation /
invitations and offers explicit GET /me refresh. No automatic access or Demo.

Source files: `apps/web/src/app/{App,pages}.tsx`, `shared/i18n/{ru,kk}.ts`.
New tests: `src/test/auth-onboarding-readiness.test.tsx`,
`e2e/auth-onboarding.{acceptance,playwright.config}.ts`; selected existing money
journey tests from own QA c1ea88a in `e2e/voice-integration.*`. Three existing
screenshot tests accept an optional output root, preserving tracked design PNGs.

[Audit, contract, captain questions, commands and limits](../SELLER_REGISTRATION_AUDIT.md).
[Physical Android checklist](../qa/ANDROID_VOICE_ACCEPTANCE.md).
Public Supabase settings confirm email signup enabled, confirmation required;
no signup/email was sent. HTTPS frontend/API health/CORS passed read-only probes.
Physical Android **Blocked** (no device), live Gemini **Not run / Blocked**.
Existing preview and shared services untouched.

Own final checks: npm ci, check:api, typecheck, lint, build, format:check and
diff --check passed. **254/254 unit/component**, strict microphone **35/35**,
Auth onboarding browser **7/7**, microphone browser **18/18**, standard
Seller/Analytics/public **24/24**, existing Auth/Customers QA **21/21**, full
synthetic money/Analytics journey **1/1**. Counts overlap across suites as noted
in the audit. These are not live Auth/DB/Gemini or physical Android results.
New mobile/desktop empty-state PNGs inspected locally; existing tracked design
screenshots unchanged. Current exact commit: `git log -1 --format=%H`.

Published verified implementation:
`54a78322495ebdf13fd339dbdbecde61bcda7f88`.
**[Open Draft PR #31](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/31)**,
base `integration/voice-preview-061`, head
`feature/seller-registration-onboarding`. Push successful and local/remote
HEAD verified equal; GitHub reports mergeable=true, merged=false. This final
documentation-only checkpoint records publication; use `git log -1 --format=%H`
for its own exact hash. Do not merge or deploy without the next task.

Captain/backend questions:
[PR #18 comment](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/18#issuecomment-6217630633).
No onboarding answer received at publication. Physical Android checklist is
ready for a human operator; signup/callback/resend are intentionally unimplemented.

Next: captain answers onboarding questions, approves callback URLs/provisioning,
then implement signup/confirmation/resend through the same AuthProvider.
Do not invent membership APIs or rebase/merge other branches automatically.

The sections below describe historical Analytics/design snapshots.

# Seller web — текущая передача Analytics

2026-10-16. Новая ветка `feature/seller-analytics` от согласованной капитаном `origin/integration/local-combined-check`, актуальная база **58d4eb47e0d5e6d06c8d4af1e56eedbe2fd65f76**, отдельный worktree `work/qadam-seller-analytics`. После начального2089e44 капитан опубликовал Analytics0.6/cd655e9; свои изменения сохранены, неопубликованная ветка обновлена fast-forward rebase без merge PR14. Маршрут `/seller/analytics` в том же приложении и SellerLayout. Дизайн/финансовые/public-модули сохранены.

Live GET Analytics7/30 подключён по OpenAPI0.6/generated через общий Bearer-клиент, runtime validation, AbortSignal, ручной retry и existing money invalidation prefix. Отдельный явный Demo adapter не вызывает API и не включается автоматически. Четыре KPI, дневной/почасовой графики, таблицы/keyboard, RU/KZ и ширины360/390/768/1440. Backend/контракты не редактировались. Liveклиент проверяется синтетическимиHTTP/SDK fixtures; реальная8018недоступна. Точные файлы, архитектура, команды, отличия PR #14, ограничения и итоговые проверки: [SELLER_ANALYTICS_HANDOFF](../SELLER_ANALYTICS_HANDOFF.md).

Итог:207 unit/component (полный serial-прогон),24 standard+Analytics E2E,21 existing QA E2E passed; typecheck/lint/build/check:api/format:check/diff passed.7 новых PNG просмотрены. Commits Demo484eb48, Livec6e80b5, UIca948ea; tests/docs2be68accfddf52091323d53f500f714872ecf1d4. **[Open Draft PR #16](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/16)** в integration/local-combined-check создан, push успешен, remote/local HEAD совпали; GitHub mergeable=true, merge не выполнен. Финальный docs-only commit обновляет публикацию, текущий полный hash — git log -1 --format=%H. Backend/OpenAPI/generated/финансовые/public-модули, main, PR11/12/14 сохранены.

Ниже сохранена историческая передача design PR #11; её branch/API/test результаты описывают тот snapshot, а не новую Analytics задачу.

# Seller web — передача интегрированного дизайна

2026-10-16. Рабочая ветка **feature/seller-design-integration**, отдельный worktree `../qadam-seller-design`. Base — `origin/integration/team-mvp`, точный исходный HEAD **3d009dc86c93debcab05dedda530b7d1fe62a304** (Draft PR #8). Источник готового дизайна — **a77f1a02b240dbf9e8c627937a5cb6445d92fb51**. Старую feature/seller-dashboard, ветку QA test/seller-regression и чужие PR не изменять.

## Что сделано

Ограниченным diff перенесены Manrope с локальным fallback для казахских букв, Qadam tokens/brand, зелёная палитра, карточки, кнопки, формы, dashboard и мобильное меню. До переноса проверено: затронутые production-файлы не менялись между общей seller-основой b3d0328 и интеграцией 3d009dc. Пакеты, контракты и финансовые модули старой seller-ветки не переносились.

Мобильное меню закрывается после перехода, Escape и browser Back/Forward, возвращает фокус. Поиск клиентов/заявок и локальные фильтры каталога, RU/KZ, CustomerPicker сохранены. В финансовом Demo нет записи и вымышленных итогов: для долгов/истории/summary показано явное пояснение отсутствия серверных данных. До 1100 px финансовые формы располагаются в одну колонку, серверные KPI — в две; на desktop сохраняются две/четыре колонки.

Публичная витрина получает согласованную палитру и Manrope через CSS aliases `.ex`, без изменения её файлов. В `apps/web/.gitattributes` зафиксированы LF для JS/MJS/HTML: исправлена исходная Windows-проблема format:check при core.autocrlf=true.

## Что сохранено из Team MVP

Без изменений: apps/api, OpenAPI 0.4.0 и generated.ts, API/bindings/gateway, auth/runtime/providers/router/modules.ts, queries, features/voice/ledger/summary/explore/inquiry, 3D assets, package/lock. Продажа, погашение, голос/ручной ввод, подтверждение, точное тело и Idempotency-Key при повторе, beforeunload money-pending guard, серверные балансы и итоги остаются кодом интеграции. Summary находится также на экране Sale; Dashboard не получает вымышленных KPI.

Работают все интегрированные маршруты: /login; /seller; /seller/{customers,inquiries,catalog,sale,debts,history,summary}; /; /venues/:slug; /shops/:slug. Live API требует окружения капитана; Demo не заменяет живой сервер. GET/PATCH заявок и каталог через public shop уже есть в 0.4.0 — старые утверждения об отсутствии этих API больше не актуальны.

## Проверки и ограничения

Из apps/web: npm ci; npm run check:api; npm run typecheck; npm run lint; npm test; npm run build; npm run test:e2e; npm run format:check. Фактические итоговые результаты фиксируются в [основном handoff](../SELLER_FRONTEND_HANDOFF.md) после завершения прогона. Чужие результаты backend/live не выдаются за собственные.

Новые настоящие screenshots запущенного приложения: [team-mvp-design](../screenshots/team-mvp-design). Seller screenshots — явно read-only Demo, публичные — явно обозначенные API test fixtures. Финансовые операции не имитировались как успешные.

Собственный live acceptance **Blocked**: на 127.0.0.1:8000 connection refused, в новой рабочей копии нет apps/api/.env, apps/web/.env.local и паролей тестовых владельцев. Публичные настройки восстановить из защищённо переданного окружения; секреты/JWT не записывать в документы/Git. Общую БД не мигрировать и не очищать. Физический Android недоступен, выполнена только Chromium browser emulation.

npm audit сообщает 3 унаследованных dev findings в Vitest/@vitest/mocker/Tinypool (1 moderate, 2 critical); audit --omit=dev — 0. Обновление тестового стека требует отдельной задачи; package/lock сохранены. Build сохраняет предупреждение о большом 3D chunk и пустом auth chunk при отсутствии публичной auth-конфигурации. Это не ошибки сборки.

## Продолжение и Git

Не делать merge в main или integration/team-mvp, не использовать force. Новый Draft PR должен иметь base integration/team-mvp, head feature/seller-design-integration, название `feat(seller): integrate merchant redesign into team MVP`. Итоговый commit/push/PR записаны в основном handoff; текущий точный HEAD — `git log -1 --format=%H`.

Следующий шаг: review нового Draft PR капитаном, затем собственная live-приёмка Supabase login, /me, разрешённые точки, customers/create/reload/logout/cache и финансовых/публичных сценариев на согласованных учебных данных. Физический Android и настоящий микрофон проверить отдельно. QA-ветку и PR второго Codex не объединять автоматически.

Полный состав файлов, команды и статус: [SELLER_FRONTEND_HANDOFF](../SELLER_FRONTEND_HANDOFF.md). Визуальные решения: [SELLER_DESIGN_NOTES](../SELLER_DESIGN_NOTES.md). История старых seller-этапов сохранена в Git (b3d0328 / a77f1a0), текущая база — Team MVP.

## Проверено в новой design integration ветке

Финальный прогон: npm ci, check:api, typecheck, lint, build, format:check — passed; **84 unit/component (8 файлов), 14 Chromium E2E**. Ширины360/390/768/1440, 20 новых PNG. История тестового WebGL stub/Windows LF исправлена без изменения production API/финансовых функций. Финальные Git refs/PR и подробные ограничения — в основном handoff. Это новые собственные результаты; live-результаты капитана не включены в эти числа.

## Опубликовано

Проверенный code commit **3faa4b23e6c973836ba1099e7695546ec427eb65**, push успешен и local/remote hash совпал; fetch/pull --ff-only своей ветки — Already up to date. Base повторно проверен:3d009dc86c93debcab05dedda530b7d1fe62a304. Новый **open Draft PR #11**: https://github.com/foxfordkz-cyber/qadamx-taraz/pull/11, base integration/team-mvp. Эта запись отдельным docs commit дополняет проверенный код; актуальный итоговый HEAD — git log -1 --format=%H. Новому Codex продолжать только feature/seller-design-integration. Merge не выполнялся.

## 2026-10-24 — Diploma extension / feature/ml-sales-debt-research

Текущая задача выполняется в отдельном worktree `work/qadam-ml-sales-debt-research`.
База — `main:2518b2e80b8c8ef881063a968645382d61aeb37e`. После fetch удалённой
integration/team-mvp нет; её исторический head 3d009dc входит в main (ещё 344 commit).
Чужие ветки/PR не объединялись, финансовые команды, Auth, Voice и Flutter сохранены.

Готово: `/seller/research` RU/KZ, прогноз 7/30 с baseline/ridge и MAE/RMSE,
правила риска долга, анкета с согласием и приватным paged review/export.
В Demo используются явно обозначенные синтетические примеры; POST выключен.
Живые endpoints — новые `/businesses/{id}/research/forecast`, `/debt-risk`,
GET/POST `/feedback` на существующем JWT/membership. Live-развёртывание не проводилось.
Все прежние paths и schemas OpenAPI структурно совпадают с базой; дополнения — API0.8.0.

Основные новые модули, изменённые файлы, этапы и вклад: `docs/diploma-evidence/contributions.md`.
Результаты и ограничения проверок: `docs/diploma-evidence/test-execution.md`.
Архитектура, ER, данные, методы, screenshots и готово/запланировано:
`docs/diploma-evidence/README.md`. Исследовательские планы —
`docs/ml-evaluation-plan.md`, `docs/user-research-plan.md`.

Этапы 1–4 опубликованы: 8804795, 6bdaeb6, 45b33ab, b7c4750.
Итоговый HEAD читать через `git log -1 --format=%H`; финальная публикация
зафиксирована ниже. Не использовать старые ветки из
предыдущих разделов этого handoff для продолжения данной задачи.

Команды (Windows: npm.cmd при запрете npm.ps1):
- API: `cd apps/api`; `uv sync --locked`; `uv run ruff check app tests`;
  `uv run ruff format --check app tests`; `uv run python -m app.export_contracts --check`.
- PostgreSQL tests: **отдельная пустая БД с именем *_test**, отличная от DATABASE_URL;
  `TEST_DATABASE_URL` указывает только на неё; `uv run pytest -q --tb=short`.
  Fixture применяет/откатывает миграции и очищает только тестовую схему.
- Web: `cd apps/web`; `npm ci`; `npm run generate:api`; `npm run check:api`;
  `npm run typecheck`; `npm run lint`; `npm test -- --maxWorkers=1`;
  `npm run build`; `npm run format:check`; `npm run test:e2e`;
  `npx playwright test -c e2e/research.playwright.config.ts` (Chrome, localhost:4296).
- Demo: `npm run dev -- --port 5173 --strictPort`; /login → Посмотреть демо →
  Ещё → Прогноз и обратная связь. Для Demo реальные ключи не нужны.
- Вычисления: из API `uv run python -m app.evaluate_research --synthetic --horizon 7
  --output ../../tmp/research-synthetic-7.json`; реальные экспорты не коммитить.

Новая миграция 0009_research_feedback применялась только в локальной тестовой БД.
Shared rollout требует капитана, backup/recovery и retention/withdrawal процесса.
Новых env и зависимостей нет. Прогноз без 98/144 полных дней unavailable; реальные
данные не получены. Debt rules не являются ML, вероятностью или просрочкой:
для обучения нужны проверенные сроки/исходы. Реальных участников/анкет/метрик качества
модели нет. Перед recruitment назначить ответственного, контакт, защищённое хранение
и удаление за 90 дней; автоматического purge нет. Синтетические результаты не
подтверждают научную гипотезу. Production rollout и физические устройства не проверялись.

### Публикация diploma extension — 2026-10-24

Проверенный implementation commit: **4021cf2e9796d59d38cf787cc1e8bea2f8f8fea4**.
`fetch --prune` и `pull --ff-only origin feature/ml-sales-debt-research` прошли;
push успешен, local/remote HEAD этого commit совпали. Base main остался
2518b2e80b8c8ef881063a968645382d61aeb37e. Создан
[Draft PR #100](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/100),
base `main`, head `feature/ml-sales-debt-research`. Эта последующая docs-запись
сохраняет ссылку и проверенный code SHA; её hash — в истории ветки.

Финальные проверки: 437/437 backend на отдельной PostgreSQL, 625/625 unit/component,
6/6 research E2E. Default E2E: 43 passed/1 failed; после исправления устаревшего
ожидания навигации отдельный повтор этого теста — 1/1 passed. Полный прогон не
выдаётся за all-green одной командой. TypeScript/lint/build/format/API generation
и проверка воспроизводимости — passed. Существующие warning сборки/зависимостей,
предыдущие падения и ограничения сохранены в test-execution.md.

Продолжение: review PR и миграции 0009 капитаном; согласовать rollout и процедуру
согласия/удаления, затем получить реальные полные ряды и проверенные debt labels.
До этого не заявлять научный выигрыш модели, результаты опроса или live-приёмку.
Merge/deploy не выполнялись. Не переносить работу обратно в старые feature-ветки.

GitHub подтвердил `mergeable: true` (конфликтов с main нет). После push штатная
Vercel integration автоматически сообщила успешный branch preview; deploy-команды
агент не запускал. Preview не проверялся с живым backend и не подтверждает rollout
миграции или production-приёмку. Локальные результаты тестов остаются отдельными
от этих GitHub/Vercel статусов.

## 2026-10-24 — PR100: проверка от браузера до PostgreSQL

Продолжение только в `feature/ml-sales-debt-research`, исходный HEAD29da962 совпал
с remote; main2518b2e не изменился. [Полный отчёт и команды](../diploma-evidence/end-to-end-acceptance.md).
Исправлены дробные MAE/RMSE меньше одного тиына; добавлена ссылка из правил риска
на существующие открытые продажи клиента. Production Auth/ledger, backend-код,
миграции и контракты в этом продолжении не изменялись.

Новый `tests/research_browser_server.py` используется только для isolated E2E:
подписанный тестовый JWT, настоящий FastAPI/SQL, запрет непустой/общей БД, никаких
mock research-ответов. Новые `research-postgres.acceptance.ts` и config проверяют
оба прогноза, SQL-суммы, потерю ответа после commit, повтор без дубля, consent422,
подменённый JWT401, чужую точку404 и сохранность ledger.

Результаты: 627 unit/component, 47 профильных backend, 44 общих E2E, 6 research
fixture E2E и 3 HTTP/PostgreSQL E2E — все passed. Lint/typecheck/build/format/API
checks прошли. Предыдущие ошибки запуска/SQL-верификатора и выбора точки после
reload сохранены в отчёте; они не выдаются за успешные прогоны.

Вручную через browser automation выполнен **настоящий Supabase login**, проверка
7/30 и RU/KZ, риска400₸ и тестового отзыва: receipt совпал с SQL, одна строка с
consent=true, текст прочитан после reload. Использованы только синтетические
данные отдельной локальной PostgreSQL, не реальные записи production-точки.
Сервер уже переведён на обычный `uvicorn app.main:app`, без test Auth маршрутов.

Оставлены локальные API8320 и web4298: http://127.0.0.1:4298/seller/research.
Игнорируемые apps/api/.env и apps/web/.env.local содержат только локальные/public
настройки, не пароль/JWT. БД qadam_research_browser_20261024_manual_test — отдельная
loopback55439. После reload выбрать QA history point заново: общий BusinessProvider
не хранит выбор между reload. Unsaved feedback остаётся только в памяти вкладки.

Hosted OpenAPI0.7.2 не имеет research endpoints; Vercel Preview перенаправляет на
Vercel login. Доступ владельца/защита не обходились и не менялись. Shared migration,
реальные merchant data и production-приёмка остаются отдельными зависимостями.
Проверенный код и evidence опубликованы commit
`9fafacb9243f1569b856dfe953acbc216b7ec561`; push в
`origin/feature/ml-sales-debt-research` успешен, local/remote HEAD совпали.
Продолжение остаётся в [Draft PR #100](https://github.com/foxfordkz-cyber/qadamx-taraz/pull/100),
base `main`. Отдельный documentation follow-up фиксирует публикацию; его SHA можно
получить через `git log -1 --format=%H`. Merge и production deploy не выполнялись.

## 2026-10-24 — Research stabilization, PR100

Активная ветка `feature/ml-sales-debt-research`; исходный HEAD
`8bbc0acae75d2fea23c9e95ce4f36f91e9b7b4e4`, base main
`2518b2e80b8c8ef881063a968645382d61aeb37e`. Ошибочное Stage 1 задание отменено;
до начала исправленной задачи рабочее дерево было чистым, отменять чужой код не
потребовалось. Независимая сессия assistant factual validation не затронута.

Эта запись **заменяет прежнее ограничение выбора точки после reload**: выбранный
ID хранится в sessionStorage отдельно для API/пользователя и восстанавливается
только из актуального разрешённого списка /me. Отозванная/чужая точка не
восстанавливается. Auth epoch, права API и финансовые расчёты не менялись.

Отзыв/согласие/исходный idempotency intent сохраняются в памяти Runtime отдельно
по точке и поколению сессии при SPA-переходах. Добавлены RU/KZ unsaved-состояние,
предупреждение reload/logout и подтверждённое удаление неотправленного черновика.
После неизвестного POST сохраняется тот же ключ/тело, даже если повтор вернул 4xx;
автоматических отправок нет. Успешная квитанция остаётся при SPA-переходах.
Текст/ключ не сохраняются в Web Storage. При подтверждённом reload/logout, expiry
или падении процесса они могут потеряться; предупреждение браузера — best effort.
После потери состояния сначала посмотреть «Мои сохранённые ответы».

Прогноз показывает диапазоны дат, границу история/прогноз и читаемый прокручиваемый
график; категории долга пояснены как баллы приоритета. Методика, MAE/RMSE, правила
риска, серверные суммы и API0.8.0 сохранены. Backend, миграции, OpenAPI/generated,
AuthProvider, Voice и ledger в этой стабилизации не изменены.

Проверки финального кода: **639/639 unit/component**, **47/47 профильных backend**,
**44/44 общих E2E**, **6/6 Research fixtures**, **4/4 настоящих HTTP/PostgreSQL E2E**.
TypeScript, lint, build, format, API check, backend ruff/export прошли. Общий E2E
использовал CLI timeout60s, без retries; SQL — отдельную новую БД loopback55439.
Предыдущие failures не скрыты: startup timeouts, ожидание отменённого reload,
переход меню и устаревшее ожидание выбора точки. Команды, длительности, ограничения
и полный контекст: [stabilization-20261024.md](../diploma-evidence/stabilization-20261024.md).

Изменённые области: app/business-selection.ts (новый), App/runtime/layout;
features/seller/research; shared/i18n RU/KZ; business-selection/research-feedback
unit tests; test setup; research-postgres и analytics E2E; Research evidence/docs.
Точный перечень: `git diff --name-status 8bbc0ac..HEAD`.

Локальный запуск оставлен на http://127.0.0.1:4298/seller/research (обычный API8320,
реальная Supabase сессия, отдельная **синтетическая** PostgreSQL). Проверены 7/30,
400₸ риска и сохранение выбора после reload; новые screenshots находятся в
`docs/diploma-evidence/screenshots/`. Это не проверка реальных merchant данных
и не результаты участников исследования. Автотесты используют отдельный test issuer.

Hosted backend вновь сообщил 0.7.2 без Research, Preview требует Vercel login.
Production-ready не заявляется. Нужны review капитана, совместимый backend,
согласованная миграция0009/backup, доступ Preview, реальные полные данные и
retention/withdrawal процедура. Rollback: предыдущий frontend/API artifact;
feedback table не удалять без отдельного решения/backup. PR100 остаётся Draft,
main/shared DB/deploy не изменены. Публикация и проверенный code SHA — ниже.

### Публикация стабилизации

Проверенный implementation commit: **cc02e75f7d5a12ca8b1d171498f3cc4e513db59f**.
Fetch/prune и ff-only pull успешны; main остался 2518b2e. Первый push оборвался
из-за сетевого reset; обычный повтор с HTTP/1.1 завершился успешно. GitHub API
подтвердил совпадение PR head с локальным cc02e75, Draft=true, mergeable=true.
Этот последующий docs commit фиксирует code SHA и точный перечень файлов; его
собственный hash доступен через `git log -1 --format=%H`. Код после тестов не менялся.
Продолжение — только review и согласование release dependencies из отчёта,
не автоматический merge или production rollout.

## 2026-12-03 — release/public: редизайн, онбординг, публичный деплой

Сделано: дизайн «Bazaar ledger» (`shared/tokens.css`, `shared/brand.css`, Noto Serif в
`public/fonts`), цвета вынесены в токены; форма создания точки для нового продавца
(`app/onboarding.tsx`, бэкенд `POST /api/v1/me/business`); сообщение «сервер просыпается»
(`shared/api/wakeup.ts`); `VITE_PUBLIC_SITE_URL`; SPA-fallback `404.html` для Render.
Контракт: `packages/contracts/openapi.json`, `generated.ts` перегенерированы.
Проверки на коммите 6fc233b: `tsc -b` чисто, `npm run lint` чисто, `vitest` 644/644.
Развёртывание и действия владельца — `docs/PUBLIC_RELEASE.md`.
Ограничения: live-проверка в браузере ещё не выполнена (API ждёт `DATABASE_URL` и
`AI_API_KEY` от владельца); остальные экраны (кабинет — долги, платежи, аналитика и др.)
получают новый стиль через токены, но отдельно не пересняты. Следующий шаг: после секретов —
пройти сценарий регистрации→продажа→оплата→аналитика на живом URL и снять скриншоты.
## Stage 6 — локальная интеграция Research и factual validation, 2026-10-25

Отдельный worktree `work/qadam-diploma-integration`, ветка
`integration/diploma-research-ai-validation`, без upstream и без push.
Research PR100/head `1ece13a1a255e301526af93bb7ac38faeba0b047` и исходные
ветки не изменены. Main по финальному fetch: `2518b2e80b8c8ef881063a968645382d61aeb37e`.
Проверенный локальный Stage1 bundle: delivery `17f6f6037d6bcc2eadb9711aa2d04f275833a751`,
implementation `6ac5266abddffa7f1278d403ece55cc3eba457a1`.
Merge только в локальную integration: `ae43dc25543ab261511c8b5f5982c7dfe8112da8`.
Единственный конфликт в DECISIONS: сохранены обе добавленные секции.

Новые harness/E2E: `3c9ed301a0e0d087298b0fb80b558f527d8b75d3`.
Пути: `apps/api/tests/diploma_browser_server.py`,
`apps/web/e2e/diploma.acceptance.ts`, `apps/web/e2e/diploma.playwright.config.ts`.
Production Auth/ledger/UI, generated contracts и frozen 42 не редактировались
поверх исходных реализаций. Новых production-дефектов в combined-прогонах не выявлено.

Фактически прошли 526 backend, 639 frontend unit/component и 86 E2E;
typecheck/lint/format/build/check:api/Ruff — passed. Первый backend запуск
потребовал исправления только shell isolation variables, второй — pytest basetemp;
полный повтор прошёл без пропусков. Детали, команды и ограничения:
`docs/diploma-evidence/integration/combined-test-report.md`.

Полный seller SQL-сценарий: клиент → продажа 3000/1000 → доплата 500 → reversal
доплаты → текстовый offline AI draft 1200/1200 → явное сохранение → analytics,
assistant, Research, risk/open-sales, feedback/reload/account switch. Итог SQL:
4200₸ продаж, 2200₸ поступлений, 2000₸ долга; повтор не создаёт дубль.
Assistant read-only проверен fingerprint всех journal rows. Stage1 comparison:
старый валидатор 19 false accepts из 24 invalid, новый 0; все 18 valid сохранены.
Это 42 синтетических paired cases, не показатель качества живой модели.

19 реальных browser screenshots, пять editable Mermaid, test/experiment results,
release/readiness и границы авторства: `docs/diploma-evidence/integration/`.
Тестовые перезаписи старых screenshot-документов сохранены в `tmp/stage6/`
и восстановлены в исходных путях; новые доказательства лежат отдельно.

Новая демонстрация этого этапа: http://127.0.0.1:4297/login, API 8316,
новая disposable БД `qadam_research_browser_stage6_demo_test` на loopback 55439.
Это **локальный synthetic JWT issuer + OFFLINE AI stub**, не Supabase live.
Тестовый вход и точные команды: `docs/diploma-evidence/integration/demo-scenarios.md`.
PID текущего запуска/логи только локально: `tmp/stage6/demo-processes.json`.
Предыдущий адрес 4298 выше относится к прошлому этапу и этим запуском не проверялся.

GO для локального командного review/учебной демонстрации; NO-GO для production.
PR100 остаётся Draft/mergeable, Vercel status success только для Research.
Preview требует Vercel login, новый hosted OpenAPI probe завершился timeout 40s;
предыдущее наблюдение 0.7.2 не считается свежей проверкой. Live AI, hosted auth,
физические устройства, реальные исследования и shared migration — не запускались.
Следующий шаг: review капитана и отдельное разрешение на публикацию integration,
затем staging rollout/0009/backup и live acceptance. Main merge/deploy не выполнялись.
Финальный docs commit этого этапа: `git log -1 --format=%H` в integration worktree.


## 2026-11-05 — core functional audit (local only)

- Branch: `fix/qadam-core-functional-audit`; source `8f5958bb0d7968730a37c87534c60d1fb5229c52`.
- Fixed CORE-AUTH-001: safe RU/KZ error categories, explicit five-second API liveness check and retry. No AuthProvider, JWT, ledger or contract changes.
- Production files: `apps/web/src/app/pages.tsx`, new `app/login-errors.ts`, `shared/i18n/ru.ts`, `shared/i18n/kk.ts`.
- New regression coverage: login classifier/health timeout, real-browser RU/KZ login errors, three exact offline extraction phrases; real PostgreSQL four Kazakh assistant questions and full repayment of one of multiple debts. Existing financial browser test now explicitly compares `/summary`, UI after reload and SQL.
- Financial checkpoint verified: sales 4200 KZT, receipts 2200 KZT, debt 2000 KZT. Synthetic isolated DB only. AI responses and local identity provider are test doubles, not live-provider acceptance.
- Authoritative run results, environment incidents and commands: root `QADAM_FUNCTIONAL_AUDIT.md`; bug reproduction: `QADAM_BUGFIX_REPORT.md`; 40 scenario groups: `QADAM_REGRESSION_MATRIX.md`. Raw local logs in `tmp/core-audit/`; curated evidence in `docs/qa/core-functional-audit/`.
- Customer editing is NOT IMPLEMENTED. Real Supabase/provider/device acceptance and merchant model accuracy remain NOT VERIFIED. Do not promote offline tests to live acceptance.
- No push, PR, merge or deploy authorized in this task. Local result commit: `git log -1 --format=%H fix/qadam-core-functional-audit`. Review the reports before any later publication; no automatic integration.

## 2026-11-07 — cross-device readiness candidate (local only)

- Branch: `feature/qadam-cross-device-readiness`, base `f2156fa6bb92016eb455b7fc1c6abf6de5ef40a8`.
  Verified implementation: `d4420fe6bc7d136b9f58bf737633840519491f78`; later documentation
  commits do not change the application. Task worktree: `work/qadam-cross-device-readiness`.
- Added `app/BusinessOnboarding.tsx`: zero-membership signup/login can create a private
  shop, recover a lost result using the same opaque user/API-scoped key, and enter the
  cabinet only after `/me` confirms membership. No auto-POST or local owner grant.
- Added `features/seller/EditCustomer.tsx` and Customers dialog: normalized metadata
  snapshots, safe same-assignment retry, conflict/refetch, returned ID/tenant/field
  validation, Unicode limits and late-session isolation. Historical "not implemented"
  statements above describe the earlier candidate, not this branch.
- Owner catalog now uses authenticated `/businesses/{id}/catalog`; private shops stay
  off public listings. API schemas/examples/generated TS are synchronized at additive
  version0.8.0. Backend migration0010 was applied only to isolated local test databases.
- Existing financial ledger, AuthProvider/JWT implementation, RU/KZ visual design,
  research, feedback, public modules and mobile sources are preserved. Manual-only
  hosting validation no longer requires optional AI/storage secrets. Runtime SQL
  provisioning is an inert reviewed template, not an applied cloud change.
- Actual tests: pytest911/911, final runtime-role9/9, Vitest665/665 (49 files), new-owner
  browser11/11, strengthened layout10/10, existing full-flow browser22/22; TypeScript,
  lint, format, build, Ruff and both contract checks passed. Initial failures and
  exact reruns are disclosed in `QADAM_CROSS_DEVICE_TEST_RESULTS.md`.
- New-owner financial scenario:4200 KZT sales/2200 receipts/2000 debt, four rows,
  same-key replay, customer editing with unchanged ledger, reload, logout/login,
  independent context and accountB denial. UI/API/SQL matched;16 restored table
  hashes/counts matched. These use synthetic isolated Auth/AI and real PostgreSQL.
- Screenshots: `docs/qa/cross-device/README.md` (15 curated images,360/390/768/1366/1920,
  RU/KZ). **EMULATED**, not physical phone or second-laptop verification.
- Reproduce from `apps/web`: `npm ci`, `npm run typecheck`, `npm run lint`,
  `npm run build`, `npm run format:check`, `npm run check:api`,
  `npm test -- --maxWorkers=1 --testTimeout=15000 --hookTimeout=60000`.
  For real local SQL/browser commands and NEW EMPTY DB safety gates, follow
  `QADAM_CROSS_DEVICE_TEST_RESULTS.md`; do not run fixture migrations against shared DBs.
- Public NO-GO: hosted API observed0.7.2 lacks this candidate; real Supabase/email,
  approved hosted origins/migration/runtime role, physical devices and live AI remain
  unverified. No real or paid provider request was made. Seven moderate dev dependency
  advisories remain; production npm audit reports zero findings.
- Next owner step: review five root `QADAM_*` reports and approve isolated hosting,
  exact callback/allowlist, managed DB/backup/migration and live acceptance separately.
  No push, PR, merge, deploy or shared DB mutation is authorized or performed here.

### 2026-11-07 — actual local login CORS defect and running user session

The user reproduced login failure despite API health200. Direct browser preflight
returned400: the local test issuer omitted Supabase SDK apikey/x-client-info/
x-supabase-api-version headers. Previous routed Playwright requests concealed it.
Only the loopback test issuer now allows these headers; exact origin restrictions,
JWT, memberships and production CORS remain unchanged. Regression verifies normal
browser login/reload without request interception, and HTTP preflight accepts SDK
headers while rejecting unrelated origins/headers. Pytest1/1 and browser4/4 passed
(new-owner ledger workflow, mobile RU/KZ pages, un-intercepted login).

Current user environment: http://127.0.0.1:4316 (API8336, PostgreSQL55444), isolated
`qadam_research_browser_user_cors_20261107_test`. Owner a@research.example.test uses
the fixture's documented synthetic-local-only password; c is also registered by the
financial regression. This is not real Supabase or live AI. Identity state is in
process memory; the fixture refuses restarting over a nonempty DB. Preserve its DB.
Browser login and loaded analytics/research were also verified interactively in IAB.
The earlier4314/8334 environment and its data were preserved. Background launch
commands were policy-blocked; new servers run in managed terminal sessions and were
left running at the user's request. Details/logs: ignored tmp/user-session-20261107/.
No push, merge, deploy or shared database changes.

## 2026-11-07 — persistent local restoration

New START_QADAM/STOP_QADAM/CHECK_QADAM and RESET_QADAM_PASSWORD launch a persistent
LOCAL DEVELOPMENT environment at http://127.0.0.1:4318/local. Real React build is
served by FastAPI; owned PostgreSQL17/55445 stores ledger, durable SQLite stores
local identities/hashed passwords/rotating refresh sessions, disk ES256 key keeps
sessions valid across restart. Existing JWT claim validation and tenant membership
remain enabled. Production AuthProvider, ledger and shared contracts unchanged.
Files: scripts/local_runtime.py, apps/api/tools/local_auth.py, local_app.py,
local_console.html; standalone tests/test_persistent_local_auth.py and opt-in
web e2e/persistent-local.*. Data/credentials/models stay outside Git in
%LOCALAPPDATA%/QadamX-local, protected by Windows user ACL. Old55444 cluster dump
preserved in tmp/local-restoration-backup; old ephemeral identities not reassigned.

Own checks: pytest11, Vitest68/6files, TypeScript/build, Ruff/targeted ESLint and
Chrome full financial+STOP/START+SQL/tenant/research/feedback scenario1 passed
(2.1min). UI/API/SQL matched4200/2200/2000 KZT,4 immutable operations. Initial
temp ACL/startup/cold-build failures disclosed in QADAM_LOCAL_FUNCTIONAL_READINESS.md.
No real AI/provider call, physical microphone or Windows reboot is claimed here.
See QADAM_LOCAL_START_GUIDE.md. User now requests free local AI feasibility; models
are being evaluated separately, not silently substituted for production providers.
No push/PR/merge/deploy/shared DB changes. Leave owned runtime running for user.

### Final acceptance result

Chrome: 2/2 passed (1.4m), separate cluster tmp/local-final-acceptance-1794037541.
UI/API/SQL agree: sales4200, receipts2200, debt2000 KZT, four ledger operations.
Owner/customer creation, sale, partial payment, repayment/reversal, history,
Dashboard, 7/30-day analytics, research insufficient history, debt rules,
feedback, tenant isolation, logout/login and full STOP/START passed.
Actual local Whisper file -> API normalization -> model -> draft -> visible UI
passed; all financial fields stayed empty and balances unchanged. Browser supports
secure context/MediaRecorder/getUserMedia; physical microphone not exercised.
No cloud calls. TypeScript, targeted ESLint, API type check and project Ruff passed.
Screenshots and actual audio timing: apps/web/test-results/persistent-local.*.
No push, merge, deploy, shared DB change or Windows reboot.

## 2026-11-07 — Whisper to configured cloud extraction

Added request-scoped WhisperExtractionProvider in tools/local_ai.py, wired only
by local_app when a real provider is configured and local Whisper exists. Audio
stays local, only pinned STT text reaches existing Gemini/OpenAI adapter. Existing
25-second deadline, strict JSON, factual grounding, memberships and explicit
confirmation remain. No extra parsing retry. Assistant implementation already
selects authenticated fact IDs and renders RU/KZ on server; it remains disabled
without configuration, not falsely represented as a working live model.
Current ai.env has no key/model. Hardware i3-1220P, 7.7GiB RAM, ~0.8GiB free;
only downloaded Qwen3:0.6b available, prior real evaluation 3 timeouts and a wrong
amount. No larger model installed or live cloud call made. Full AI/physical-mic
acceptance is BLOCKED; previous Whisper-file/financial E2E does not prove it.
New bridge tests are explicit provider doubles, not real AI measurements.
Validation: 30 extraction/voice boundary tests and 89 assistant semantics tests passed; Ruff and diff check passed. Live provider and physical microphone not run.

## 2026-11-17 — editable free Whisper text, advice mode and Taraz reference

Local build only: VITE_LOCAL_AI gates free transcription and a separate labelled
Gemini business-advice tab. Existing shop-fact mode stays intact. Quota0 is explicit;
no automatic request/retry/save. Advice clears/cancels on business/account/locale
change. Local status fetch has5s deadline and retry UI. START offers synthetic AI
runtime versus original offline runtime, never merges their data.

Research includes TarazReference.tsx and downloadable taraz-open-data.json:
4 Taraz markets from the regional administration's publication28.05.2025;
retail161.5/wholesale108.1 billionKZT are Jan–Apr2025 Zhambyl REGION aggregates,
not Taraz city or shop totals. Source and check date17.11.2026 shown in RU/KK.
No private merchant transactions, assumed addresses, partner claims, seed writes
or forecast input. Exact source is recorded in JSON and QADAM_LOCAL_START_GUIDE.md.

65 focused frontend tests PASS across6files; final advice/reference edits rechecked
5/5. TypeScript, targeted ESLint, API contract check PASS. Local production build
PASS, existing >500kB chunk warning. Backend79PASS. No new live Gemini calls;
the prior grant is exhausted, local money operations remain available.
Browser reproduction (synthetic existing account, no money writes/cloud calls):
set QADAM_LOCAL_TOOLS_HOME to checkout/tmp/gemini-browser-20261115, then from
apps/web run `npx playwright test -c e2e/local-tools.playwright.config.ts`.
First run passed reference/download/RU-KK/Whisper, then failed because the test
looked for the Dashboard assistant trigger on Sale. Corrected test navigates to
/seller before opening the panel. Second run exposed an overly exact accessible
name (the actual Dashboard button includes its description); fixed the locator.
Full corrected Chrome rerun:1PASS/23.2s (35.3s including startup). Verified real
login, RU/KK reference, JSON download,390px no horizontal overflow, real Whisper
file→editable transcript, correction, quota0 disabled advice, zero draft/financial/
assistant/advice POSTs and unchanged cloud allowance. No product failure is hidden
by a targeted rerun. Screenshots remain ignored under apps/web/test-results.
Physical microphone not exercised; audio is
the existing Windows Irina synthetic WAV, processed by real offline Whisper.

## 2026-11-17 — actual paid model acceptance under renewed owner grant

Owner explicitly renewed10calls/$0.30 synthetic-only. Added optional editable
Whisper transcript path and RU/KK advice live acceptance in local-gemini.acceptance.ts.
No key in source; allowance outside Git. Five actual calls used,5left; $0.15 reserved,
actual billing unavailable. All five provider calls succeeded; no paid auto-retries.
Voice full browser/API/SQL7,000/3,000/4,000 KZT PASS53.9s, including post-ASR name
correction Морат→Марат, real Gemini candidate selection, explicit save, fact-bound
RU/KK Assistant and reload. This synthetic account is separate from the previously
open user's test account; all prior records remain.

Real general RU advice was displayed; initial combined live test then found a
product defect: locale remount reset the advice tab. Preserve the selected tab in
identity/business-scoped ModeContext outside the locale-keyed private Session.
Private question/answer still clear on locale change; identity/business resets mode.
Remove fact-only intro in advice mode. Added Dashboard regression;33component tests
PASS, TypeScript/lint/build/contracts PASS. First new test had a test-only TypeScript
option error and then targeted Analytics (whose panel closes on locale change);
corrected Dashboard regression passes. KK-only live continuation PASS18s, no RU
resend. Combined two-language test was not rerun; don't report a clean full suite.

Local runtime remains ready; chat browser has existing signed-in AI TEST account,
advice tab and voice sale tab left open. Background Chrome auto-login helper was
blocked by automatic approval review; used regular browser UI without a helper.
No microphone was activated by agent. Physical audio acceptance remains user's
next check; displayed evidence comes from real model calls plus synthetic WAV.

## 2026-11-17 — expanded official Taraz reference

Research reference now includes seven named markets (added Ақсай, Нұралы,
Ауыл Береке) and city infrastructure totals: 14 markets, 4 specialized / 10
universal, 9,200 trading places, 355,914 m². Source:
https://www.gov.kz/org/zhambyl-kasipkerlik/activities/67953 . The source describes
2024 results and 2023–2025 plans but does not date the city counts precisely;
JSON uses null dates and both languages explicitly warn these are not 2026 totals.
Existing regional figures and dated source remain unchanged. No ledger, forecast,
customer, backend or Auth data changed; downloadable JSON retains provenance.

Verified: reference component 1 PASS, TypeScript and targeted ESLint PASS,
local frontend build PASS (existing large-chunk warning), diff check PASS.
Running local app verified in browser in RU and KK with all seven names,
city totals and historical scope visible. Updated old local-tools E2E's market
count; did not run that exhausted-budget scenario against an active allowance.
Backend/database/Auth report READY. No model requests made in this task;
status at verification showed 3 remaining calls (previous task snapshot was 5).
Do not treat this allowance as a Google quota or replenish it by replacing a key.

## 2026-11-17 — hide local diagnostic banner

At the user's request, local_app no longer injects /local/banner.js into React
pages. Diagnostics remain at /local; model budgets, confirmation, Auth and data
are unchanged. Python compile and diff check passed. Restarted the same owned
synthetic runtime; frontend/backend/database/Auth READY, 3 AI calls remaining.
Browser dashboard verified without the yellow strip; screenshot tmp/banner-removed.jpg.

## 2026-11-23 — local coursework laboratory

Open /seller/research#coursework-lab with the local seller account. The local API
replays the approved GRU-42 checkpoint on the UK holdout (7/30 days), compares
weekly naive and observed gross sales in GBP, and serves the aggregate workbook.
The extension covers Dec 2009–Nov 2010 from Chen, Online Retail II (CC BY 4.0).
It is disjoint from the 373 coursework dates and excluded from model training.
Rebuild aggregates with scripts/build_coursework_data.py using the approved
Coursework_Submission.zip and the UCI-502 archive. Source DOI links and filter
definitions are in the workbook. Qwen3:0.6b uses Ollama on localhost:11434 and
selects sentences from retrieved public research passages in RU/KK. When Ollama
is unavailable, the UI labels retrieved passages separately. Start Ollama on
Windows before the local Qadam launcher. No Gemini budget is required.
Three backend regressions passed; signed-in Chrome acceptance (30-day chart,
table, local generation and Excel download) passed. All 738 exported workbook
rows were reconciled with the processed CSV.

## Local research assistant — 2026-11-23

The research lab now indexes excerpts from 18 approved coursework pages, four
repository contracts and public data. Loopback Ollama Qwen3 1.7B generates prose
from ranked passages. Evidence opens locally by document ID. Unsupported figures,
incomplete or missing responses show excerpts only. The small models can still
misinterpret a source; Kazakh debt-age acceptance returned excerpts only.
Four backend checks passed. Signed-in Chrome typed a free-form debt-age question,
received a Qwen answer referring to the sale, verified the analytics source and
downloaded the workbook (52.9s). Cloud counter stayed at two.

## 2026-11-23 · Local shop studio

Open `/seller/deep-learning` in a signed-in local cabinet. The first screen plans today's receipts from the active shop's server summary. The seller can describe a target, new sales and expected debt collections to loopback Qwen3 1.7B, review its proposed amounts, edit the payment share and inspect the remaining gap. This is a read-only calculation. The language model receives the entered text and candidate amounts. It does not need store balances or a Gemini allowance.

The shop-pattern tool trains a 7→3→7 autoencoder on up to 180 complete days from that specific ledger. It reserves 28 days for threshold calibration and seven days for scoring. Weekday medians come exclusively from training. Fewer than 91 days or insufficient training variation produce an explicit data requirement. Flags indicate unusual windows and require human interpretation.

The optional benchmark uses public UK sales in GBP. MLP, LSTM and GRU replay seed-42 checkpoints, with a seasonal reference, editable history, weekly occlusion and held-out error inspection. A separate public-data autoencoder has its own weights. Download the existing workbook from that section. Feedback collection and the public Taraz panel were removed from the research screen. The feedback API and stored records remain available to existing clients.

Verified locally: 11 backend tests, 27 related component tests, TypeScript, lint of the new screens and React build. Two signed-in Chrome scenarios exercised shop planning, model comparison, counterfactuals, memory, anomaly thresholds, RU/KZ, 390 px, source retrieval and dataset download. A further Chrome run parsed “25 мың / 15 мың” using local Qwen into 25000 / 15000 before applying and editing the plan. Two separate browser regressions exercised business research navigation and errors. Model performance on a merchant population has not been evaluated.

## 2026-11-24 · Seven-day sales forecast

Open `/seller/deep-learning#week` after local sign-in. The shop tab forecasts seven daily sales totals in KZT using up to a year of completed ledger days. It requires 112 days and sufficient activity. A CPU-trained temporal Conv1D reads a 14-day window and predicts seven days directly. Four earlier seven-day windows select between it and repeating the previous week by aggregate MAE. Selection precedes the final refit and uses no test observations. The screen reads ledger data under the existing business membership check.

The UCI Online Retail tab replays the first seven held-out days, 9–15 November 2011, in GBP. The initial fit used 315 days, validation used the following 28, and the final fit used 343. Test MAE/RMSE were 13,043.74/20,102.87 for Conv1D and 10,501.73/14,393.42 for the seasonal baseline, which also won validation. This is a separate seed-42 experiment. Reproduce the public replay from `apps/api` with `.venv/Scripts/python.exe -m tools.weekly_cnn`.

Verified locally with 14 backend tests, 13 related frontend tests, TypeScript, lint checks on the change, the frontend build and an authenticated Chrome scenario in RU/KZ including a 390 px viewport. The current test shop has six complete days and displayed the short-history message. The seven-day forecast and observed sales were verified on the public replay.

## 2026-11-25 · Basket recommendations in the local sales studio

Open the local seller cabinet, then **Студия продаж → Дополнить корзину** or **Сауда студиясы → Себетті толықтыру** at `/seller/deep-learning/basket`. Choose up to three catalogue items or reveal a masked historical receipt. All inference runs in the browser from a lazy-loaded checkpoint. The page uses a public UK gift catalogue. Local merchant adoption would require line-item receipts with stable product IDs and separate evaluation.

Training source: D. Chen, [Online Retail II](https://doi.org/10.24432/C5CG6D), UCI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Train with `python scripts/train_basket_model.py <UCI-502.zip>` using numpy and openpyxl. Data preprocessing keeps positive UK purchases and distinct catalogue products per receipt. Select 120 products by training-period receipt frequency. Training covers December 2009 through October 2010. Model: learned 24-dimensional item embeddings, mean pooling, a 48-unit ReLU layer and a masked softmax objective. Seed 42; 20 epochs. Shipped data contains weights, aggregate metrics, catalogue labels and the product sets for six held-out examples. No customer or invoice identifiers are exported.

Held-out evaluation: November 2010, one fixed mask per eligible receipt, seed 73. One to three products are visible; all remaining catalogue items form the target set. At least one of the top three matched in 822/1685 receipts for the neural model, 498/1685 for training popularity, and 823/1685 for the cosine co-purchase baseline. Training used 10,773 eligible receipts. These figures measure recovery of hidden products; commercial impact requires a separate field evaluation.

Verified locally in signed-in Chrome: entry through the studio, RU/KZ, all three recommendations, revealing a real match, switching receipts, removing all items, recomputing a custom basket, reload and a 390 px viewport. The existing seven-day Conv1D browser regression also passed. Two inference unit tests passed, including parity with the offline rankings across all six samples. TypeScript, the local Vite build, targeted ESLint and Python Ruff passed.

## 2026-11-25 · Weekly stock planning by product

Open `/seller/deep-learning/stock` from the local seller studio. Compare a quantile MLP (8 → 32 → 16 → 2), a radial basis function network (24 training-set centres with a learned output layer), and empirical P50/P90 from the last eight weeks. Switch SKU and held-out week, reveal observed unit sales, or enter eight weekly totals for your own item. The editable stock level determines the indicative top-up, rounded up to whole units. Own-item figures stay in the browser and carry no store-specific accuracy claim.

Source: D. Chen, [UCI Online Retail II](https://doi.org/10.24432/C5CG6D), CC BY 4.0. Aggregate positive UK lines with numeric invoices and merchandise codes into Monday–Sunday totals; deduplicate identical invoice/SKU/quantity/timestamp/price lines. Keep the 80 most frequent products by distinct pre-validation invoice count. Complete weeks span 2009-12-07 through 2010-11-28. Calendar weeks with no retained sales are zero. Observed sales exclude returns and omit unmet demand.

Rebuild with `python scripts/train_stock_models.py tmp/uci-retail-ii.zip` (numpy, openpyxl, seed 42). Only preceding weeks enter the scale and features. Both networks use 45 epochs and train on 2,480 SKU-weeks. On the next 640 SKU-weeks (September 6–October 31), mean pinball loss across P50 and P90 selected MLP. Freeze weights and method selection before the final 320 SKU-weeks (November 1–28). Test MAE / mean pinball loss / count covered by P90: MLP 146.80 / 64.99 / 290, RBF 146.41 / 65.89 / 287, empirical baseline 145.99 / 69.35 / 244. The empirical baseline had the lowest median absolute-prediction error averaged over the test cases (MAE); MLP had the lowest combined quantile loss. Real inventory levels and supplier lead times are unavailable.

Verified locally: six model unit tests (including inference parity for every held-out SKU-week), three signed-in Chrome scenarios (stock, basket and seven-day forecast), TypeScript, Vite build, targeted ESLint and Ruff. Stock acceptance exercised RU/KZ, both networks, P50/P90, actual sales, switching weeks and products, custom/zero history and 390 px layout.

## 2026-11-25 · Local research assistant

Open `/seller/deep-learning#research-rag` after signing in. Auto mode searches the project's documents and studio artifacts. For other topics it can answer from the installed Qwen model. The screen identifies the basis of each answer. In the personal-text mode, paste a passage or select up to four UTF-8 TXT/Markdown files (32 KiB each). Search ranks overlapping excerpts within the request. The answer links to the project source or identifies the selected file and passage. Closing the form clears its material. The feature uses loopback Ollama and requires no cloud key. Store totals remain available through the seller report.

Two signed-in Chrome scenarios passed with local Qwen3 1.7B. The assistant cited the basket evaluation on 1,685 receipts, explained day and night in Russian, and selected the Kazakh club schedule from two files. The coursework validation source remained accessible. A separate general-knowledge question about lunar phases in Kazakh produced an inaccurate explanation. Use the source excerpts to check important claims. Live web search is unavailable.

The seven related backend test modules passed all 48 tests in the isolated local PostgreSQL test run, including membership and file limits. TypeScript, the local Vite build, targeted ESLint and Python Ruff passed.

## 2026-11-25 · Risk-focused seller studio

The default /seller/deep-learning screen now opens Business risks, with cash stress, debt priorities, sales anomalies and a seven-day forecast. Experimental comparisons, basket recommendations and the research assistant are absent from this screen's navigation. Existing direct routes remain accessible. The Research entry is labelled Business risks in RU/KZ.

The new seven-day cash scenario uses five explicit seller inputs: current available cash, expected sales, fixed payments, variable cost of those sales, and expected debt collections. Receipts depend on the selected immediate-payment share. A 10/20/30/50% sales decline scales revenue and variable costs while keeping fixed payments constant. Results show operating contribution after the entered costs, closing cash, cash without debt collections and break-even sales when contribution margin is positive. Inputs stay in component memory, reset on reload and business/session changes, and never become ledger writes. Existing ledger totals are displayed separately. No current cash balance is inferred from today's receipts.

Debt priorities reuse the validated, paginated server debt-risk response and existing rule explanations. Neural anomaly detection and forecasts use existing business-scoped endpoints with their data sufficiency states. The scenario is arithmetic using seller assumptions. Default probability, a trained loss model and guaranteed profit are unverified. Costs are assumed paid within seven days, collection amounts are hypothetical, and intraweek due dates, inventory timing and omitted costs limit interpretation.

Validation: 18 unit/contract-reader tests passed, plus TypeScript, targeted ESLint and the local Vite build. Signed-in Chrome checked a 20% sales reduction, collection dependency, a 13,000 KZT cash shortage at zero immediate payment, RU/KZ, 390 px layout, debt API and reload clearing.

Final Chrome run passed all three scenarios: the risk screen (including real anomaly/forecast API responses), existing stock planning and basket recommendations. Build retains the existing large-chunk advisory.

## 2026-12-03 · QadamX redesign, price check, smart tools

Done: full visual redesign (reference: miscstudio.nl style, own layout/copy) — new tokens and
fonts (`shared/tokens.css`, `public/fonts`), public home rebuilt (`features/explore/ExplorePage.tsx`,
`explore-x.css`, `HeroScene.tsx` WebGL dot-matrix mark), login/registration panel with the same
mark (`shared/ui/BrandArt.tsx`), cabinet layer `shared/qadamx.css`, dark sidebar, "Smart tools"
row on the cabinet home (loss prevention → `#price`, 7-day deep-learning forecast → `#week`, RAG →
`#research-rag`; demo links to `/seller/research`). Risk studio gained the price/discount tab
(`research/priceCheck.ts` + 4 unit tests). Fixed a live outage: the old hero fetched an HDR from a
CDN and its failure blanked the public home; the scene now has no network dependency and its own
error boundary.

Checks: `tsc -b`, `eslint .`, `prettier --check`, vitest 57 files / 694 tests, Playwright 44/44
(local config; analytics KPI colour expectation updated to the new white), screenshots at 360/390/
768/1440 regenerated in `docs/screenshots`. Contract/API unchanged.

Limits: WebGL effects are decorative and skipped without WebGL; the price check uses only the
seller's numbers (no rent or other costs — those stay in the cash tab).

## Mal bazar/catalog restyle + "What to do today" + range report

Done: public inner pages (`VenuePage`, `ShopPage`, `MalBazarPage`) use the home style
(`PublicNav`, `explore-inner.css`); cabinet headings `app/page-style.css`; cabinet home list
`features/seller/TodayList.tsx` (+ `today-list.css`, test `src/test/today-list.test.tsx`); API
`app/today_routes.py`, `services/today.py`, `today_schemas.py`, `tests/test_today.py`; OpenAPI and
`generated.ts` regenerated. Docs: `docs/ml/range-forecast-report.md`, `docs/defense-qa-kk.md`,
`docs/future-work-payment-behaviour.md`.

Checks: API pytest 1037 passed, ruff clean; web tsc, eslint, prettier, `check:api`, vitest 708
passed; Playwright main config 35/44 (the 9 others need the QA config — with it analytics and
ledger-reading pass except 3 "customer beyond 50" tests, which also fail on the previous commit:
the by-ids lookup is rollout-gated). Live: `/today` and `/lab/deep-learning/range` verified with
synthetic QA data (removed afterwards).

Limits: demo mode shows no Today list (needs server data). Range coverage measured only on
synthetic shops. Next: only bug fixes.

## Final check 2026-12-04
All 37 Playwright configs run: [E2E_MATRIX.md](../E2E_MATRIX.md) (24 green, 8 red from stale test
expectations that also fail at `439e857f`, 5 not run). "Customer beyond 50" tests pass with their
own config (it sets `VITE_CUSTOMER_IDS_ENABLED=true`; the hosted build pins it true and the API
supports `ids`); my earlier failures came from using the wrong config. Docs aligned with code
(README, PUBLIC_RELEASE, ml/README, PROJECT_STATUS), demo script `docs/defense-demo-kk.md`.


## 2026-12-04 · analytics 3D, speed, CSV, guide, CI

Done: analytics count-up and a lazy 3D week × weekday sales view with exact-value table
(`features/seller/analytics/Landscape*.tsx`, `landscapeModel.ts`); renamed `landscape.ts` →
`landscapeModel.ts` (case-insensitive clash with `Landscape.tsx` broke `tsc` on Windows/macOS);
count-up progress clamped (first frame could show a negative amount). Seller screens are lazy chunks
(`app/App.tsx`, `app/modules.ts`), Manrope is woff2: first-load transfer of the public home 642 → 454 KiB
in a local production build. CSV export of history and debts (`features/ledger/csv.ts`, buttons in
`Ledger.tsx`; client-side, integer tiyn → decimal, formula-safe, BOM). Three-step guide card on the
cabinet home. CI: `.github/workflows/ci.yml` (API ruff + pytest with PostgreSQL service; web check:api,
tsc, eslint, prettier, vitest, build). `npm audit fix`: 0 production advisories.

Checks: tsc, eslint, prettier clean; vitest 713 (under heavy machine load 3–6 timing flakes that pass in
isolation); Playwright root 44/44, analytics 44/44, seven repaired configs green; API pytest 746 passed,
300 PostgreSQL tests skipped locally (no PostgreSQL available here; CI runs them, first CI run not yet seen).
Lighthouse mobile: live site before = 57 (FCP/LCP 5.5 s, TBT 250 ms); after, this machine could not
compute a score (page "too slow", TTI undefined, also for the old build served locally), so no "after"
score is claimed.

Limits: 3D checked in local demo mode at 360/1440 RU/KZ (screenshots `docs/screenshots/analytics-3d-*`),
not on the live signed-in cabinet or a phone. CSV names resolve only for customers already loaded.

## 2026-12-04 · проверка перед защитой

CI починен и зелёный (https://github.com/bekzatwr/qadamx/actions/runs/47356059844): checkout с полной историей
(тесты читают старые коммиты), БД-роль не должна называться `qadam` (как схема: `$user` в search_path ломал
`alembic check`), `DATABASE_URL` указывает в никуда, тесты используют только `TEST_DATABASE_URL`.
Нестабильные Vitest: причина — неограниченный параллелизм jsdom-воркеров на 12 потоках при ~1 ГБ свободной
памяти; `maxWorkers: 4` (+ ожидание ленивых экранов) → 713/713 в 2 из 2 запусков и в CI.
Lighthouse mobile на этой машине шумит: 5 запусков живого сайта дали 49, 35, 28 и два не посчитанных
(TTI не определился); медиана посчитанных = 35 при базовом одиночном 57 до ленивой загрузки. Локальное
сравнение сборок старая/новая: 39/34/— против 31/29/39 — различие внутри шума; детерминированно лишь
передача: 642 → 455 KiB. Улучшение скорости по баллу не доказано. Следующий шаг — измерение на другой машине.

## 2026-12-04 · живая проверка «Демо дүкен» (владелец вошёл сам)

Все 12 пунктов меню открываются с бейджем «Синтетические данные»: главная, продажа, «Мне должны»
(283 807 ₸, совпадает с SQL; кнопка CSV), аналитика (продажи за 7 дней 174 470 ₸, совпадает с SQL), Qadam AI,
заявки, клиенты, каталог, история (CSV), итог дня, студия продаж (ведёт на аналитику), прогноз и долги.
«Итог дня» и «Продажа» за сегодня показывают 0 ₸: синтетика кончается 2026-12-03, это не ошибка.
Аналитика при первой загрузке после простоя дважды показала «Нет связи с сервером»; после «Повторить»/перезагрузки
грузится (API Render free засыпает). 3D на живом сайте: 1440 RU — работает (холст, таблица 33 строки), 360 KZ —
работает, но высокие столбцы обрезались сверху. Исправлено (`LandscapeScene.tsx`: камера отодвигается на узком
холсте), выкачено, проверено локально в demo-режиме 360/1440 RU/KZ (скриншоты `docs/screenshots/analytics-3d-*`).
Повторно на живом сайте после фикса проверить не удалось: в панели браузера пропал WebGL — и это показало, что
запасной вариант работает (переключателя 3D нет, остаётся таблица). На телефоне не проверено.

## 2026-12-05 — реальные данные Казахстана

Сделано: `apps/api/tools/real_data/kz_stat.py` (скачивание и разбор трёх xls stat.gov.kz по Жамбылской области),
`evaluate_monthly.py` (скользящая проверка трёх простых методов на реальном ряду), данные и `SOURCES.json` в
`docs/real-data/kz`, карточка `features/seller/research/RegionalRetail.tsx` на странице исследований
(RU/KZ, источник, JSON). Тесты: `apps/api/tests/test_real_data_kz.py` (в т.ч. сверка с независимой публикацией
акимата: янв–апр 2025 = 161,5 млрд ₸), `src/test/regional-retail.test.tsx`.
Результат на 24 месяцах: «как в прошлом месяце» 20,9 %, «год назад» 10,1 %, «год назад с ростом» 2,1 % MAPE.
Ограничения: данные области, не города и не магазина; реальные продажи магазина — только из CSV продавца с согласия.
Следующий шаг: получить реальный CSV от тарзского продавца и прогнать `evaluate_csv.py`.

## 2026-12-05 — синтетический «Демо дүкен» удалён из Supabase

По явному согласию владельца: бэкап в схему `backup_demo_20261205` (1390 операций, 60 клиентов), затем удаление только дүкена `a807a6e0-…` в одной транзакции; триггер `operations_immutable` на время отключён и сразу включён обратно (проверено). Настоящий магазин «Lfkf» не тронут (0 операций, как и раньше). Демо-режим сайта (`/demo`) не затронут. Записи выше про «Демо дүкен» описывают состояние до удаления.

## 2026-12-05 — Қазақстан 3D картасы вместо схемы трёх площадок Тараза

Удалены `TarazMap`, `TarazMapScene`, `tarazLayout` и их тест: схема Тараза с тремя моделями больше не показывается. На главной и на `/venues` — 3D-карта Казахстана (`KazakhstanMap`/`KazakhstanScene`, данные `kzRegions.json`, 16 из 20 регионов, stat.gov.kz) и список площадок (`VenueList`). Страница одной площадки с её 3D-моделью (`VenueScene`) не менялась. Проверено локально: tsc, eslint, prettier, vitest (одиночные падения под нагрузкой — известная нестабильность, при отдельном запуске проходят). В живом браузере карта ещё не просмотрена.
