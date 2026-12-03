# Публичный релиз Qadam Business (ветка `release/public`)

Отдельный публичный стенд на бесплатных тарифах. Он **не заменяет** исходный
production (`qadamx-taraz.onrender.com`, `qadamx-taraz.pages.dev` и их Supabase) и не
трогает сервис `green-pavlodar-api-demo`. Исходный `render.yaml` не менялся; бюджет для
нового стенда — `deploy/render.public.yaml`.

## Состав

| Часть | Где | Примечание |
| --- | --- | --- |
| Web (статический сайт) | Render `qadam-web` | сборка `npm run build:hosted`, `SPA_404_FALLBACK=true` |
| API | Render `qadam-api` (free, Frankfurt) | `deploy_start.py`, health `/api/v1/health` |
| БД + Auth | Supabase проект `qadam-public` | схема `qadam` = результат Alembic 0001–0009 |
| AI | Gemini через серверный адаптер | ключ только в `AI_API_KEY` |

## Что делает владелец (секреты не попадают в чат и репозиторий)

1. Render → `qadam-api` → Environment: `DATABASE_URL` (Supabase pooler URI с паролем БД)
   и `AI_API_KEY`. Остальные нечувствительные переменные уже заданы.
2. Supabase → Authentication → URL Configuration: Site URL = адрес `qadam-web`;
   Redirect URLs добавить `<адрес qadam-web>/auth/callback`.
3. Supabase → Authentication → Providers → Email: «Confirm email» выключить, если
   письма с подтверждением не нужны (иначе новому продавцу придёт письмо; callback поддержан).
4. `ALLOWED_ORIGINS` у API = JSON-список с точным origin `qadam-web`, например `["https://qadam-web-ct8e.onrender.com"]` (без `*`).

## Самостоятельная регистрация

`POST /api/v1/me/business` создаёт для вошедшего пользователя собственную торговую
точку (идемпотентно, под advisory-lock на пользователя). Точка попадает в скрытую
площадку `independent-sellers` (`geometry_status=none`), поэтому не появляется на 3D-карте.
Все остальные запросы по-прежнему проверяют членство в точке (тест
`apps/api/tests/test_onboarding.py` — изоляция между продавцами).

## Ограничения бесплатных тарифов

- Render free: сервис засыпает после ~15 минут простоя, первый запрос ~50 с;
  в интерфейсе показывается сообщение «сервер просыпается» после 4 с ожидания.
  512 МБ ОЗУ, 750 часов/мес.
- Supabase free: проект ставится на паузу после недели без активности; 500 МБ БД.
- Gemini free: суточные квоты; при исчерпании остаётся ручной ввод.
- Фото/хранилище отключены (`LIVESTOCK_DEMO_MODE=true`): «Мал базар» на этом стенде не публикует фото.

## Откат

Render → сервис → Deploys → предыдущий деплой → «Rollback». Миграций сверх 0009 нет;
данные не мигрируются при откате.
