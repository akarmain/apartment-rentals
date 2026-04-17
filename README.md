# Kopeika Apartments

Стартовая структура monorepo для MVP сервиса посуточной аренды квартир.

## Стек

- `backend/` — FastAPI, Pydantic Settings, структура под SQLAlchemy 2.0, Alembic, S3-интеграцию.
- `frontend/` — Next.js App Router, TypeScript, Tailwind CSS, структура под shadcn/ui, React Query и Zustand.
- `docker-compose.yml` — PostgreSQL для локальной разработки.
- `.env` в корне — единый файл конфигурации для backend, frontend и Docker Compose.

## Быстрый старт

1. Подготовьте переменные окружения:

```bash
cp .env.example .env
```

2. Запустите PostgreSQL:

```bash
docker compose up -d postgres
```

3. Запустите backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e .
alembic -c alembic.ini upgrade head
python -m app.db.seed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health endpoint:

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

4. Запустите frontend в отдельном терминале:

```bash
cd frontend
npm install
npm run dev
```

Frontend будет доступен на `http://localhost:3000`.

## Конфигурация

Backend читает корневой `.env` через `backend/app/core/config.py`.

Frontend читает тот же корневой `.env` в `frontend/next.config.ts` через `@next/env`. Публичные переменные должны иметь префикс `NEXT_PUBLIC_`.

Docker Compose автоматически использует корневой `.env` для настройки PostgreSQL.

### S3 uploads

Для `POST /api/uploads/listing-image` backend загружает файл в S3-совместимое хранилище через переменные:

- `S3_ENDPOINT_URL`
- `S3_REGION`
- `S3_BUCKET_NAME`
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `S3_PUBLIC_BASE_URL`
- `S3_CA_BUNDLE`

`S3_CA_BUNDLE` опционален и должен указывать на файл CA bundle, если S3 endpoint использует корпоративный или приватный CA. SSL-проверка в рабочем коде не отключается.

## База данных

Миграции выполняются из папки `backend/`:

```bash
cd backend
source .venv/bin/activate
alembic -c alembic.ini upgrade head
```

Seed-данные создаются воспроизводимым скриптом:

```bash
cd backend
source .venv/bin/activate
python -m app.db.seed
```

Seed идемпотентен для тестовых данных: повторный запуск обновляет базовые demo-записи и не создает дубли аккаунтов `new_0`, `new_1`, `data_0`, `data_1`.

## Backend API

Все write/read endpoints, завязанные на активного пользователя, принимают `X-User-Id`. Значением может быть числовой `users.id` или тестовый `account_key`, например `data_0`.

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

Пример запроса:

```bash
curl -H "X-User-Id: data_0" http://localhost:8000/api/my/listings
```

Swagger UI доступен на `http://localhost:8000/docs`.

## Backend checks

```bash
cd backend
source .venv/bin/activate
ruff format --check app tests alembic
ruff check app tests alembic
pytest tests
```

## Структура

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
    utils/
  alembic/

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
    ui/
  hooks/
  lib/
    api/
    utils/
  stores/
  types/
```

## Текущий каркас

- Backend: `GET /api/health`.
- Backend DB: SQLAlchemy-модели, Alembic initial migration, async session, repository foundation и seed-скрипт.
- Backend API: listings, bookings, notifications, uploads; бизнес-правила бронирований в `BookingService`.
- Frontend: стартовая страница поиска с demo-карточками объявлений.
- Инфраструктура: PostgreSQL в Docker Compose и единый корневой `.env`.
