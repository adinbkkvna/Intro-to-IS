# Инструкция: от нуля до работающего сайта (VS Code + PostgreSQL + GitHub)

Подходит для Windows и Mac. Делайте шаги по порядку. Если что-то не работает, смотрите раздел «Если что-то сломалось» в конце.

## Часть A. Установите программы (один раз на компьютер)
1. **Node.js (версия LTS)**: nodejs.org. После установки откройте НОВЫЙ терминал и проверьте: `node -v` (должно быть 20 или выше) и `npm -v`.
2. **PostgreSQL и pgAdmin 4**: postgresql.org/download. Запомните пароль пользователя `postgres`. Порт оставьте 5432.
3. **Git**: git-scm.com. Проверка: `git --version`. Один раз задайте имя и почту:
   `git config --global user.name "Ваше Имя"` и `git config --global user.email "you@example.com"`
4. **VS Code**: code.visualstudio.com. Расширение GitLens по желанию.

## Часть B. Откройте проект в VS Code
1. Распакуйте `gym-booking-site.zip`. Получится папка `gym-booking-site`.
2. VS Code: File > Open Folder > выберите `gym-booking-site`. Слева должны быть папки `src`, `public`, `db`, `tests` и файл `package.json`.
3. Откройте терминал внутри VS Code: Terminal > New Terminal. Он сразу открывается в папке проекта.

## Часть C. Создайте базу данных
1. pgAdmin 4 > Servers > PostgreSQL > правый клик на **Databases** > Create > Database. Имя: `gym_site`. Save.
2. Скопируйте `.env.example` в файл `.env` (в VS Code: правый клик > Copy, Paste, Rename).
   Терминал Windows: `copy .env.example .env`. Mac: `cp .env.example .env`.
3. Откройте `.env` и поменяйте две строки:
   - `DATABASE_URL=postgresql://postgres:ВАШ_ПАРОЛЬ@localhost:5432/gym_site` (вместо ВАШ_ПАРОЛЬ подставьте пароль от postgres)
   - `JWT_SECRET=` любой длинный случайный текст (или сгенерируйте: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   Кавычки не нужны. Сохраните файл (Ctrl+S).

## Часть D. Запустите сайт
В терминале VS Code вводите по одной команде:
```
npm install
npm run db:setup
npm run db:seed
npm start
```
- `npm install` скачивает нужные библиотеки (один раз).
- `db:setup` создаёт все таблицы. ОН СТИРАЕТ старые данные, используйте только в начале или чтобы сбросить базу.
- `db:seed` добавляет демо-классы, тренеров, участников и расписание.
- `npm start` запускает сервер. Откройте в браузере **http://localhost:3000**.
- Вход: `member@gym.local` / `Member12345` (обычный участник) или `admin@gym.local` / `Admin12345` (менеджер, отчёт).
- Остановить сервер: Ctrl+C. Чтобы сервер перезапускался сам при правках кода: `npm run dev`.

Тесты (должны пройти все 27): `npm test` (база должна быть создана и заполнена).
Посмотреть таблицы: pgAdmin > gym_site > Schemas > public > Tables > правый клик на `members` > View/Edit Data > All Rows.

## Часть E. Загрузите проект на GitHub (делает одна из вас: Адина)
1. github.com > New repository. Имя: `gym-booking-system`. Выберите **Private**. НЕ ставьте галочки README, .gitignore, license (они уже есть в проекте). Create.
2. Settings > Collaborators > Add people: добавьте Наиму, Томирис, Аймана, Айзере по их именам на GitHub.
3. В терминале VS Code:
```
git init
git add .
git status
```
   Посмотрите список: файлов `.env` и папки `node_modules` там быть НЕ должно (они в `.gitignore`). Если `.env` в списке, остановитесь и не продолжайте.
```
git commit -m "Initial website: login, booking, trainers, report, tests"
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/gym-booking-system.git
git push -u origin main
```
GitHub попросит войти через браузер (или используйте Personal Access Token вместо пароля). Обновите страницу репозитория: файлы должны появиться.

## Часть F. Остальные участницы: получить код и работать
```
git clone https://github.com/ЛОГИН_АДИНЫ/gym-booking-system.git
cd gym-booking-system
```
Откройте эту папку в VS Code и повторите части C и D. У каждой своя база и свой `.env`.

### Ежедневная работа (каждая студентка)
```
git checkout main
git pull
git checkout -b naima/password-reset       # имя / тема
# правим свои файлы в VS Code
npm test                                    # все тесты должны пройти
git add .
git commit -m "Add password reset"
git push -u origin naima/password-reset
```
Затем на GitHub нажмите «Compare & pull request» > Create. Другая участница смотрит изменения и нажимает «Merge». После этого все делают `git checkout main` и `git pull`.

### Кто какие файлы правит
| Кто | Файлы |
|---|---|
| Наима | src/security.js, src/middleware/auth.js, src/routes/auth.js, SECURITY.md |
| Томирис | db/schema.sql, scripts/seed.js, scripts/db-setup.js |
| Айман | src/app.js, src/db.js, src/routes/booking.js, me.js, admin.js |
| Адина | public/ (html, css, js), tests/ |
| Айзере | docs/ (результаты опроса, требования) |

Если изменили `db/schema.sql`, скажите всем: после `git pull` нужно снова выполнить `npm run db:setup` и `npm run db:seed`.

## Если что-то сломалось
| Сообщение | Что делать |
|---|---|
| `'node' is not recognized` | Закройте и снова откройте VS Code после установки Node |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL не запущен. Windows: Службы > postgresql > Запустить. Mac: запустите Postgres или `brew services start postgresql` |
| `password authentication failed` | Неверный пароль в `DATABASE_URL` в файле `.env` |
| `database "gym_site" does not exist` | Создайте базу в pgAdmin (часть C, шаг 1) |
| `EADDRINUSE: port 3000` | Уже запущена другая копия. Закройте её или поставьте `PORT=3001` в `.env` |
| Страница открывается, но вход не работает | Не выполнили `npm run db:seed` |
| Много упавших тестов | `npm run db:setup`, `npm run db:seed`, затем `npm test` |
| `git push` отклонён | `git pull --rebase`, затем `git push` |
| `.env` виден в `git status` | Не коммитьте. Проверьте, что файл `.gitignore` есть и в нём есть строка `.env` |
