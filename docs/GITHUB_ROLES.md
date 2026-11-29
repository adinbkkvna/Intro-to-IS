# Who uploads which files to GitHub

Repository: Intro-to-IS. Rule: each student commits only the files of their own feature, with a clear message, then pushes.
Before you start: `git pull`. After you finish: `git status` must show `nothing to commit`.
Important: never delete or shorten a line you do not understand (for example `const { Pool } = require('pg');` in `src/db.js`). After every change run `npm test`; if it is not green, do not push.

| Student | Promised feature | Files to commit |
|---|---|---|
| Naima | Back: tests and user flow (plus security) | `tests/site.test.js`, `tests/week12.test.js`, `tests/week13.test.js`, `tests/week14.test.js`, `tests/helpers.js`, `scripts/make-report.js`, `docs/TEST_REPORT.md`, `src/security.js`, `src/middleware/`, `src/routes/auth.js`, `SECURITY.md` |
| Tomiris | Interface: partial payment (plus database) | `public/js/payments.js`, `src/routes/payments.js`, `src/services/subscription.js`, `db/schema.sql`, `scripts/db-setup.js`, `scripts/seed.js`, `src/db.js`, `src/config.js`, `.env.example` |
| Aiman | Interface: rating and feedback (plus backend core) | `public/js/rating.js`, `public/trainers.html`, `src/routes/reviews.js`, `src/routes/booking.js`, `src/routes/me.js`, `src/routes/admin.js`, `src/app.js`, `src/server.js` |
| Adina | Member's abilities in frontend (plus browser tests) | `public/js/common.js`, `public/js/app.js`, `public/index.html`, `public/register.html`, `public/login.html`, `public/sessions.html`, `public/profile.html`, `public/admin.html`, `public/manage.html`, `public/css/`, `tests/frontend.test.js`, `tests/e2e/`, `package.json`, `package-lock.json` |
| Aizere | Languages, search, filter (plus survey and docs) | `public/js/i18n.js`, `public/js/filters.js`, `docs/survey-results.md`, `docs/WEEK12.md`, `docs/WEEK13.md`, `docs/WEEK14.md`, `docs/CANCEL_POLICY.md`, `README.md`, `docs/GITHUB_ROLES.md` |

## Commands (example for Aizere)

```
git pull
git add public/js/i18n.js public/js/filters.js docs README.md
git commit -m "Languages EN/RU, search box and class filters"
git push
```

Suggested messages:

- Naima: `Tests: backend tests and user flow (87 tests)`
- Tomiris: `Interface: partial payment 25/50/100 percent`
- Aiman: `Interface: stars, reviews, trainer ratings`
- Adina: `Frontend: member pages, profile, history, browser tests`
- Aizere: `Languages EN/RU, search and filters`

Never commit `.env` or `node_modules` (they are in `.gitignore`).
If `git push` says the branch is behind, run `git pull` and push again.
