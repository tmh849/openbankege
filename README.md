# ЕГЭ-платформа — этап 1

## Требования
- Node.js 20+
- Docker Desktop / Docker Engine
- npm

## Запуск
1. Скопируйте `.env.example` в `.env`.
2. Сгенерируйте секрет:
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`
   Вставьте значение в `GUEST_TOKEN_SECRET`.
3. Установите зависимости: `npm install`
4. Запустите PostgreSQL: `npm run db:up`
5. Сгенерируйте Prisma Client: `npx prisma generate`
6. Создайте миграцию: `npx prisma migrate dev --name init`
7. Заполните БД: `npm run db:seed`
8. Запустите приложение: `npm run dev`

Проверка: откройте `http://localhost:3000/api/health`.

## Проверка гостевого входа
Выполните `curl -i -X POST http://localhost:3000/api/guest`.
В ответе должна быть `Set-Cookie: ege_guest=...; HttpOnly`.

## Важные замечания
- Seed создаёт искусственные демонстрационные задачи, а не официальные задания ЕГЭ. Для двух предметов и трёх банков создаётся 120 задач (20 на сочетание предмета и банка).
- `TaskAnswerKey` отделена от `Task`. Не делайте публичные запросы, включающие эту таблицу.
- Endpoint `/api/guest` создаёт гостевого пользователя и ставит подписанную HttpOnly cookie.
- Это начальная основа: перед production нужны CSRF/origin-проверки, rate limiting, Turnstile, логирование и интеграционные/E2E тесты.
- Конвертация гостя в аккаунт с email должна выполняться отдельной транзакцией после подтверждения email; нельзя переносить данные в клиенте.
- Компоненты shadcn/ui добавляются по мере реализации интерфейса через CLI; конфигурация `components.json` уже подготовлена.
