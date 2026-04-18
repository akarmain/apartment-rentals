# Kopeika Apartments

MVP marketplace-сервиса посуточной аренды квартир.

## Стек

- `backend/`: FastAPI, SQLAlchemy 2.0 async, Alembic, Pydantic Settings, S3-compatible uploads.
- `frontend/`: Next.js App Router, TypeScript, Tailwind CSS, React Query, Zustand.
- `docker-compose.yml`: PostgreSQL для локальной разработки.
- Корневой `.env`: единая конфигурация backend, frontend и Docker Compose.

## Prerequisites

- Docker Desktop или Docker Engine с запущенным daemon.
- Python `3.12+`.
- Node.js `20+` и npm.
- Доступ к S3-compatible storage нужен только для реальной загрузки изображений.
- Ключ Яндекс.Карт нужен только для интерактивной карты выбора локации.

## Env

Создайте локальный `.env` из шаблона:

```bash
cp .env.example .env
```

`.env` игнорируется Git и не должен коммититься. `.env.example` содержит только локальные placeholder-значения и пустые поля для внешних секретов.

Основные переменные:

```text
DATABASE_URL=postgresql+asyncpg://kopeika:kopeika@localhost:5432/kopeika
BACKEND_CORS_ORIGINS=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
NEXT_PUBLIC_YANDEX_MAPS_API_KEY=
S3_ENDPOINT_URL=
S3_BUCKET_NAME=kopeika-listings
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_BASE_URL=
S3_CA_BUNDLE=
```

Frontend читает корневой `.env` через `frontend/next.config.ts`. Backend читает тот же файл через `backend/app/core/config.py`.

## Install

Backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

Frontend:

```bash
cd frontend
npm install
```

## DB Up

Запустите PostgreSQL:

```bash
docker compose up -d postgres
docker compose ps
```

Если порт `5432` занят локальным PostgreSQL, поменяйте `POSTGRES_PORT` в `.env` и синхронно обновите порт в `DATABASE_URL`.

## Migrations

```bash
cd backend
source .venv/bin/activate
alembic -c alembic.ini upgrade head
```

## Seed

```bash
cd backend
source .venv/bin/activate
python -m app.db.seed
```

Seed идемпотентен для тестовых аккаунтов `new_0`, `new_1`, `data_0`, `data_1`: повторный запуск обновляет demo-данные и не создает дубли аккаунтов.

Дополнительный seed московских комнат для `data_1` загружает фотографии из локального архива в S3-compatible storage и создает реалистичные объявления без дублей:

```bash
cd backend
source .venv/bin/activate
python -m app.db.seed_moscow_rooms
```

По умолчанию используются фотографии из `/Users/akarmain/Desktop/архив фоток квартир`. Для запуска нужны заполненные S3-переменные в корневом `.env`.

Чтобы переписать demo-данные на русские, сделать аккаунты и объявления правдоподобными и добавить прошедшие бронирования:

```bash
cd backend
source .venv/bin/activate
python -m app.db.russify_demo_data
```

## Backend Dev

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check:

```bash
curl http://localhost:8000/api/health
```

Ожидаемый ответ:

```json
{
  "status": "ok",
  "service": "Kopeika Apartments API",
  "environment": "local"
}
```

Swagger UI доступен на `http://localhost:8000/docs`.

## Frontend Dev

```bash
cd frontend
npm run dev
```

Frontend доступен на `http://localhost:3000`.

## Tests

Backend:

```bash
cd backend
source .venv/bin/activate
ruff format --check app tests alembic
ruff check app tests alembic
pytest tests
```

Frontend smoke checks:

```bash
cd frontend
npm run lint
npm run build
```

`npm run lint` сейчас выполняет `tsc --noEmit`; `npm run build` используется как smoke-проверка App Router страниц.

## MVP Pages

```text
/                    поиск и выдача объявлений
/listings/[id]       страница объявления
/listings/new        создание объявления
/listings/[id]/edit  редактирование объявления
/my-listings         мои объявления
/bookings            входящие/исходящие заявки и уведомления
```

Активный тестовый аккаунт выбирается в шапке и сохраняется в `localStorage`. Frontend передает аккаунт в backend через `X-User-Id`; значением может быть `account_key`, например `data_0`, или числовой `users.id`.

## Backend API

Listings:

```text
GET    /api/listings
GET    /api/listings/{id}
POST   /api/listings
PATCH  /api/listings/{id}
PATCH  /api/listings/{id}/deactivate
PATCH  /api/listings/{id}/activate
GET    /api/my/listings
```

Bookings:

```text
POST   /api/bookings
GET    /api/my/bookings
GET    /api/my/incoming-bookings
PATCH  /api/bookings/{id}/confirm
PATCH  /api/bookings/{id}/reject
PATCH  /api/bookings/{id}/cancel-by-owner
PATCH  /api/bookings/{id}/cancel-by-user
```

Notifications:

```text
GET    /api/notifications
PATCH  /api/notifications/{id}/read
PATCH  /api/notifications/read-all
```

Uploads:

```text
POST   /api/uploads/listing-image
```

Пример:

```bash
curl -H "X-User-Id: data_0" http://localhost:8000/api/my/listings
```

## Acceptance Criteria Coverage

- Тестовый аккаунт выбирается в Header, данные React Query пересчитываются при смене аккаунта.
- Главная страница показывает seeded listings после запуска migrations и seed.
- Поиск поддерживает даты, локацию/радиус, бюджет и гостей; backend исключает пересекающиеся confirmed-брони.
- Есть страницы просмотра, создания, редактирования, активации и деактивации объявлений.
- Есть входящие и исходящие заявки, статусы, действия владельца и гостя.
- Confirmed-конфликты не допускаются при создании и подтверждении заявки.
- Конкурирующие pending-заявки автоматически отклоняются при подтверждении пересекающейся заявки.
- Уведомления создаются при ключевых действиях и доступны в dropdown.
- Upload изображений идет через S3-compatible storage; без настроенного S3 форма показывает ошибку upload и остается доступной.
- Яндекс.Карта открывается при наличии `NEXT_PUBLIC_YANDEX_MAPS_API_KEY`; без ключа доступен ручной ввод координат.
- UI использует responsive layout для desktop и mobile.
- Критичная backend-логика покрыта tests; frontend проверяется typecheck и production build.

## S3 SSL/CA Troubleshooting

SSL-проверка для S3 в рабочем коде не отключается.

Если S3 endpoint использует приватный или корпоративный CA:

1. Сохраните CA bundle локально, например `/absolute/path/company-ca.pem`.
2. Укажите путь в `.env`:

```text
S3_CA_BUNDLE=/absolute/path/company-ca.pem
```

3. Перезапустите backend.

Если upload возвращает ошибку сертификата, проверьте, что путь абсолютный, файл читается backend-процессом, а сертификат содержит полный chain.

## Troubleshooting

Docker daemon недоступен:

```text
Cannot connect to the Docker daemon
```

Запустите Docker Desktop или Docker Engine и повторите `docker compose up -d postgres`.

Локальный PostgreSQL отвечает на `localhost:5432`, но роли из `.env` нет:

```text
role "kopeika" does not exist
```

Поднимите PostgreSQL через Docker Compose или создайте роль/базу вручную с параметрами из `.env`. Для запуска без ручной настройки предпочтителен Docker Compose.

Порт занят:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

Остановите лишний процесс или используйте другой порт и обновите соответствующие переменные.

## Verification Notes

Проверка 2026-04-17:

- `ruff format --check app tests alembic`: passed.
- `ruff check app tests alembic`: passed.
- `pytest tests`: 20 passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- Backend health на `http://localhost:8000/api/health`: passed.
- Frontend root на `http://localhost:3000/`: passed.
- `docker compose up -d postgres`: не выполнено, Docker daemon недоступен в текущем окружении.
- `alembic upgrade head` и `python -m app.db.seed`: не выполнены до конца, потому что доступный на `localhost:5432` PostgreSQL не содержит роль `kopeika`.

## Structure

```text
backend/
  app/
    api/routes/
    core/
    db/
    integrations/s3/
    models/
    repositories/
    schemas/
    services/
  alembic/
  tests/

frontend/
  app/
    (public)/
    bookings/
    listings/
    my-listings/
  components/
    bookings/
    common/
    layout/
    listings/
    search/
  lib/
    api/
  stores/
  types/
```
