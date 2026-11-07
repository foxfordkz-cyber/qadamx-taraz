# Постоянный локальный QadamX — фактическая приёмка

Дата: 2026-11-07. Ветка `feature/qadam-cross-device-readiness`, исходный commit
`44f6c3dff02ef915cb6a68268ff3bcee71c30bbc`. Работа локальная; push, PR, merge,
deploy и общие БД не выполнялись/не изменялись.

## Причина и исправление

Предыдущая4316/8336 среда использовала test fixture: аккаунты и refresh tokens
в памяти, новый signing key при старте, запрет запуска над непустой БД. Исправленный
CORS устранил один отказ входа, но не делал fixture постоянным приложением.

Новый runtime4318 обслуживает исходный React + FastAPI API0.8.0, отдельный PostgreSQL
55445 с SCRAM и постоянный локальный issuer. Production `app/auth.py`, AuthProvider,
финансовые сервисы, AI-адаптеры, миграции и контракты не переписаны. Membership
проверяется штатным API; JWT проверяет штатный TokenVerifier плюс отзыв локальной
сессии. SQLite хранит только локальный Auth, деньги — в PostgreSQL.

Старый кластер сохранён и целиком выгружен в игнорируемый
`tmp/local-restoration-backup/preserved-cluster.sql` (729644bytes, dump complete).
Новая БД создаётся один раз, миграции0001–0010 применяются только к ней, перед
последующими запусками создаются резервные копии. Нет seed, очистки или reseed.

## Проверки текущего этапа

- Pytest: persistent Auth + предыдущий CORS regression — **11 passed**.
  Пароль/JWT/refresh переживают пересоздание процесса; refresh вращается, повтор
  старого отвергается; logout/reset отзывают сессии; issuer/audience/signature/
  role/expiry/session forgery отвергаются; rate limit сохраняется; чужой Origin/
  Host и неподтверждённый shutdown запрещены; readiness не раскрывает credentials.
- Первая попытка pytest упёрлась в ACL общего `%TEMP%/pytest-of-user`; фактический
  успешный запуск использовал новый `--basetemp ../../tmp/local-auth-pytest-20261107a`.
- TypeScript и локальный production build прошли. Есть существующее предупреждение
  о JS chunks >500KB; это не объявлено исправленным.
- Ruff новых Python-файлов и ESLint новых E2E прошли.
- Browser acceptance: **1 полный сценарий PASS, 2.1min**, настоящий Chrome,
  без interception. Новый аккаунт → owner-магазин → клиент → sale3000/paid1000 →
  repayment500 → reversal → sale1200/paid1200; UI/API/SQL:4200/2200/2000, ровно4
  операции, idempotency replay не создал дубль. Edit customer, reload, logout/login,
  полный STOP/START PostgreSQL+API, прежний JWT/session и данные сохранились.
  Чужой аккаунт получил404; отозванный JWT401. Analytics, forecast7/30
  insufficient_data, rules-v1 debt2000, consented synthetic feedback201 проверены.
  Mobile390 без overflow; AI без ключа503 и ручной fallback доступен.
  Первая попытка застала остановленный сервер; следующая выполнила финансовые
  действия, но cold build при restart превысил180s. Это не засчитано как полный PASS.
  Устранена лишняя пересборка при изменении launcher, проверяется warm restart.
- Vitest: **68/68, 6 файлов, 54.06s** — Auth/onboarding, research/feedback,
  microphone acceptance/known-gaps. MediaRecorder в этих component tests
  синтетический, физический микрофон ими не подтверждается.
- Скриншоты текущего browser-run: `apps/web/test-results/persistent-local.acceptanc-94684-nant-isolation-full-restart/`
  (`persistent-financial-desktop.png`, `persistent-financial-mobile.png`,
  `persistent-analytics.png`, `persistent-research.png`). Артефакты локальные,
  не опубликованы; содержат только специально созданный QA-магазин.
- START повторно вызван после выхода запускающего процесса; readiness READY.
  Настоящее окно Яндекс Браузера на `/local` также открыто и осмотрено через
  Windows UI. Компьютер не перезагружался. Сервер оставлен работающим.

## Границы результата

Реальный локальный SQL и приложение, отдельные **синтетические QA-записи**, без
mock provider/HTTP interception. Новый бизнес не имеет истории для7/30-дневного
прогноза: ожидается insufficient_data, без придуманных MAE/RMSE и прогноза.
Долговая оценка — rules-v1, не вероятность дефолта; срок оплаты неизвестен.

AI extraction и assistant: **NOT CONFIGURED**, платных вызовов0. Локальный Whisper
установлен для настоящего ASR без извлечения денежных полей. UI record/
stop/playback/file/manual fallback сами по себе не доказывают распознавание. Physical mic,
Android/iPhone и фактическая перезагрузка Windows: **NOT RUN**. Перезапуск runtime
и повторный вход проверяются отдельно; Windows reboot нельзя заявлять выполненным.
Реальная Supabase/email recovery, публичная публикация магазина, редактирование
каталога и livestock Storage не включены локальным Auth автоматически.

Вновь созданные локальные пользователи начинают с собственных приватных магазинов.
Старые тестовые аккаунты не присваиваются им по совпадению email. Старые данные
сохранены отдельно; их перенос с доказанным владельцем — отдельная операция.

Инструкция пользователя: [QADAM_LOCAL_START_GUIDE.md](QADAM_LOCAL_START_GUIDE.md).

## Final local integration — 2026-11-07

Own full backend run: 927 collected, 926 passed, one SCRAM fixture failure,
zero skipped (tmp/final-verified-backend.xml). The restricted-role test previously
created passwordless roles and inherited the admin password. It now generates
its own temporary role password; no production permissions or pg_hba were weakened.
Targeted repeat: 38 passed, zero skipped (tmp/final-scram-targeted.xml), including
runtime-role, analytics and persistent Auth/voice boundaries. The new ai.env test
uses a sentinel key and performs no provider calls. Earlier setup-only run failed
because the fixture requires a comparison DATABASE_URL; the corrected run uses an
unreachable sentinel plus a separate fresh *_test database. User DB is never reset.

Browser repetitions exposed test-selector issues (two create-customer buttons and
abbreviated date ranges), corrected in acceptance assertions without UI changes.
Do not treat these failed repetitions as a full E2E pass. Final status below.

Local Whisper base CPU INT8 is installed; independent public English-file smoke
transcribed actual speech in 8.38s. Not a physical microphone or RU/KZ accuracy test.
Three full Qwen3:0.6b extraction probes timed out; a short probe misread an amount.
This LLM remains disconnected. ASR leaves every financial field empty for the user.
Gemini/OpenAI and paid calls: none. Physical microphone acceptance: not run.

Reproduce from repository root with the API Python:
- scripts/verify_local_postgres.py (fresh empty *_test DB, all backend tests).
- QADAM_LOCAL_ACCEPTANCE=1 then scripts/verify_local_windows.py (separate cluster,
  temporary port handoff, finally restores user runtime; never run during user entry).
Models/credentials/audio stay outside Git. Production ledger/AuthProvider unchanged.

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
