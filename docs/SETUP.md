# From zero to a working site: VS Code + PostgreSQL + GitHub

Works on Windows and Mac. Do the steps in order. If a step fails, read "If something breaks" at the end.

## Part A. Install the tools (once per computer)
1. **Node.js (LTS)**: nodejs.org, install, then open a NEW terminal and check: `node -v` (20 or higher) and `npm -v`.
2. **PostgreSQL + pgAdmin 4**: postgresql.org/download. Remember the password for user `postgres`. Keep port 5432.
3. **Git**: git-scm.com. Check: `git --version`. Then set your name once:
   `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`
4. **VS Code**: code.visualstudio.com. Optional extensions: "PostgreSQL" is not needed; "GitLens" is nice.

## Part B. Create the project folder in VS Code
1. Unzip `gym-booking-site.zip`. You get a folder `gym-booking-site`.
2. VS Code: File > Open Folder > choose `gym-booking-site`. You should see `src`, `public`, `db`, `tests`, `package.json`.
3. Open the terminal inside VS Code: Terminal > New Terminal (it opens in the project folder).

## Part C. Make the database
1. Open pgAdmin 4 > Servers > PostgreSQL > right-click **Databases** > Create > Database. Name: `gym_site`. Save.
2. In the project, copy `.env.example` and name the copy `.env` (VS Code: right-click file > Copy, Paste, Rename).
   Windows terminal: `copy .env.example .env`. Mac: `cp .env.example .env`.
3. Open `.env` and change:
   - `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/gym_site` (put your real postgres password instead of YOUR_PASSWORD)
   - `JWT_SECRET=` any long random text (or generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   Do not use quotes. Save the file.

## Part D. Run the site
In the VS Code terminal, one command at a time:
```
npm install
npm run db:setup
npm run db:seed
npm start
```
- `db:setup` creates all tables (it ERASES old data, use it only at the start or to reset).
- `db:seed` adds demo classes, trainers, members and sessions.
- `npm start` prints a line that the server runs. Open **http://localhost:3000** in the browser.
- Log in with `member@gym.local` / `Member12345` (member) or `admin@gym.local` / `Admin12345` (manager report).
- Stop the server with Ctrl+C. For auto restart while you edit code use `npm run dev`.

Run the tests (all 27 must pass): `npm test` (the database must be set up and seeded).
To see tables for the survey: pgAdmin > gym_site > Schemas > public > Tables > right-click `members` > View/Edit Data > All Rows.

## Part E. Put it on GitHub (one person: Adina)
1. github.com > New repository. Name: `gym-booking-system`. Choose **Private**. Do NOT add README, .gitignore or license (we already have them). Create.
2. Settings > Collaborators > Add people: Naima, Tomiris, Aiman, Aizere (their GitHub usernames).
3. In the VS Code terminal:
```
git init
git add .
git status
```
   Check the list: `.env` and `node_modules` must NOT be in it (they are in `.gitignore`). If `.env` appears, stop and tell me.
```
git commit -m "Initial website: login, booking, trainers, report, tests"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/gym-booking-system.git
git push -u origin main
```
GitHub asks you to sign in in the browser (or use a Personal Access Token as the password). Refresh the repository page: your files are there.

## Part F. Everyone else: get the code and work
```
git clone https://github.com/ADINA_USERNAME/gym-booking-system.git
cd gym-booking-system
```
Open that folder in VS Code and repeat Part C and Part D (each person has their own database and `.env`).

### Daily work (every student)
```
git checkout main
git pull
git checkout -b naima/password-reset       # your name / topic
# edit your files in VS Code
npm test                                    # must be green
git add .
git commit -m "Add password reset"
git push -u origin naima/password-reset
```
Then on GitHub press "Compare & pull request" > Create. A teammate reads it and presses "Merge". Then everyone runs `git checkout main` and `git pull`.

### Who edits which files
| Student | Files |
|---|---|
| Naima | src/security.js, src/middleware/auth.js, src/routes/auth.js, SECURITY.md |
| Tomiris | db/schema.sql, scripts/seed.js, scripts/db-setup.js |
| Aiman | src/app.js, src/db.js, src/routes/booking.js, me.js, admin.js |
| Adina | public/ (html, css, js), tests/ |
| Aizere | docs/ (survey results, requirements) |

If you change `db/schema.sql`, tell everyone: they must run `npm run db:setup` and `npm run db:seed` again after `git pull`.

## If something breaks
| Message | Fix |
|---|---|
| `'node' is not recognized` | Close and reopen VS Code after installing Node |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL is not running. Windows: Services > postgresql > Start. Mac: open Postgres app / `brew services start postgresql` |
| `password authentication failed` | Wrong password in `DATABASE_URL` in `.env` |
| `database "gym_site" does not exist` | Create it in pgAdmin (Part C, step 1) |
| `EADDRINUSE: port 3000` | Another copy is running. Close it, or set `PORT=3001` in `.env` |
| Page opens but login says error | You skipped `npm run db:seed` |
| Tests fail with many errors | Run `npm run db:setup`, `npm run db:seed`, then `npm test` |
| `git push` rejected | `git pull --rebase`, then `git push` |
| `.env` appears in `git status` | Do not commit. Make sure the file `.gitignore` exists and contains `.env` |
