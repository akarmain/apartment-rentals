# Codex deploy notes

Короткая инструкция для быстрого обновления Kopeika Apartments на сервере.

## Контекст

- Локальный проект: `/Users/akarmain/MeGa/kopeika_apartments`
- Сервер: `root@62.217.182.52`
- Домен: `https://kopeika.akarmain.ru`
- Папка на сервере: `/var/www/kopeika.akarmain.ru`
- Production compose: `docker-compose.prod.yml`
- Traefik-сеть на сервере: `proxy`
- Контейнеры: `kopeika_frontend`, `kopeika_backend`, `kopeika_postgres`

## Быстрое обновление

Из корня локального проекта:

```bash
rsync -az --delete \
  --exclude '.git' \
  --exclude 'frontend/node_modules' \
  --exclude 'frontend/.next' \
  --exclude 'backend/.venv' \
  --exclude 'backend/.pytest_cache' \
  --exclude 'backend/.ruff_cache' \
  --exclude '__pycache__' \
  --exclude '*.pyc' \
  --exclude '.DS_Store' \
  ./ root@62.217.182.52:/var/www/kopeika.akarmain.ru/
```

Затем на сервере:

```bash
ssh root@62.217.182.52 'cd /var/www/kopeika.akarmain.ru && docker compose -f docker-compose.prod.yml up -d --build'
```

Backend при старте сам выполняет:

```bash
alembic -c alembic.ini upgrade head
python -m app.db.seed
```

Seed идемпотентен для demo-данных.

## Проверка после деплоя

```bash
curl -sS https://kopeika.akarmain.ru/api/health
curl -sS 'https://kopeika.akarmain.ru/api/listings?limit=2' | head -c 500
curl -sS -I https://kopeika.akarmain.ru | sed -n '1,14p'
```

Ожидаемо:

- `/api/health` возвращает `{"status":"ok", ... "environment":"production"}`
- главная страница отвечает `HTTP/2 200`
- listings возвращает JSON-массив объявлений

## Полезные команды

```bash
ssh root@62.217.182.52 'cd /var/www/kopeika.akarmain.ru && docker compose -f docker-compose.prod.yml ps'
ssh root@62.217.182.52 'docker logs --tail=120 kopeika_backend'
ssh root@62.217.182.52 'docker logs --tail=120 kopeika_frontend'
ssh root@62.217.182.52 'docker logs --tail=120 traefik | grep -Ei "kopeika|acme|certificate|error|warn" || true'
```

## Важные детали

- Не трогать системный nginx: публичный вход обслуживает Docker-контейнер `traefik`.
- Для HTTPS используется Traefik certresolver `letsencrypt` в labels compose-файла.
- Frontend должен ходить в API через `https://kopeika.akarmain.ru/api`.
- Секреты и production env лежат в `.env`; не печатать их в ответы пользователю.
- При изменениях Dockerfile или зависимостей обязательно запускать compose с `--build`.

