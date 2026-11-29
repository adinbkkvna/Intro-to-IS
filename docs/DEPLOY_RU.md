# Как сделать ссылку, чтобы сайт открылся у всех

## Вариант 1. Быстро, на время показа (5 минут, нужен ваш Mac)
Сайт работает на вашем компьютере, ссылка живёт, пока он включён и сервер запущен.
1. Запустите сайт: `npm start` (терминал не закрывайте).
2. Во втором терминале: `npx cloudflared tunnel --url http://localhost:3000`
   (если не находит, используйте `npx localtunnel --port 3000`).
3. В выводе будет адрес вида `https://что-то.trycloudflare.com`. Его можно отправить всем.
Минусы: компьютер не должен засыпать, ссылка меняется при каждом запуске.

## Вариант 2. Постоянная ссылка (Render, бесплатно)
1. Код должен быть на GitHub. Зарегистрируйтесь на render.com через GitHub.
2. New > PostgreSQL. Name: `gym-db`. Free. Create. Подождите, пока статус станет Available.
   Скопируйте **Internal Database URL** и **External Database URL** (страница базы, раздел Connections).
3. New > Web Service > выберите репозиторий `Intro-to-IS`.
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance type: Free
4. Environment (переменные):
   - `DATABASE_URL` = Internal Database URL
   - `JWT_SECRET` = длинный случайный текст без пробелов
   - `NODE_ENV` = `production`
5. Create Web Service. Через 2–5 минут Render покажет адрес `https://....onrender.com`.
6. Один раз создайте таблицы в облачной базе. В терминале на вашем Mac, в папке проекта (подставьте External Database URL):
   ```
   DATABASE_URL="ВАШ_EXTERNAL_URL" npm run db:setup
   DATABASE_URL="ВАШ_EXTERNAL_URL" npm run db:seed
   ```
7. Откройте адрес Render: должна появиться страница входа. Демо-вход `member@gym.local` / `Member12345`.

Примечания:
- Бесплатный сервис Render «засыпает» после простоя: первый заход занимает около минуты. Откройте ссылку за 5 минут до показа.
- Бесплатную базу Render удаляет через ограниченное время (проверьте срок на странице базы). Сохраняйте `npm run db:setup` и `db:seed`, чтобы пересоздать данные.
- В демо-данных открытые пароли `Member12345` и `Admin12345`. После показа поменяйте пароль админа или удалите демо-аккаунты.
