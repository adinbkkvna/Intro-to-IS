# FitZone: Gym Booking System (team cutefairy)

Black and red theme. The first page is the login page. Features chosen from our student survey (docs/survey-results.md): trainer profiles, class filter, evening classes, 2-hour cancel rule.

Website where members register, log in, book and cancel gym sessions, and managers see a fill-rate report.
Course: Introduction to Information Systems, KBTU.

## Team and ownership
| Promised feature | Owner | Main files |
|---|---|---|
| Back: tests and user flow | Naima | `tests/site.test.js`, `tests/week12-14.test.js`, `tests/helpers.js`, `scripts/make-report.js`, `src/security.js`, `src/middleware/auth.js`, `src/routes/auth.js`, `SECURITY.md` |
| Interface: partial payment | Tomiris | `public/js/payments.js`, `src/routes/payments.js`, `src/services/subscription.js`, `db/schema.sql`, `scripts/` |
| Interface: rating and feedback | Aiman | `public/js/rating.js`, `public/trainers.html`, `src/routes/reviews.js`, `src/routes/booking.js`, `src/routes/admin.js` |
| Member's abilities in frontend | Adina | `public/js/common.js`, `public/js/app.js`, `public/*.html`, `public/css/`, `tests/frontend.test.js`, `tests/e2e/` |
| Languages, search, filter | Aizere | `public/js/i18n.js`, `public/js/filters.js`, `docs/` |

Full list of files per person and git commands: `docs/GITHUB_ROLES.md`.

## Run it (Windows / Mac)
1. Install Node.js 20+ (nodejs.org) and PostgreSQL + pgAdmin 4.
2. In pgAdmin create an empty database named `gym_site`.
3. In the project folder: copy `.env.example` to `.env`, then put your Postgres password into `DATABASE_URL` and any long random text into `JWT_SECRET`.
4. Commands:
```
npm install
npm run db:setup     # creates tables (deletes old data!)
npm run db:seed      # demo data
npm start            # open http://localhost:3000
npm test             # 87 automated tests (backend, Weeks 12-14, frontend)
npm run test:ui      # 13 browser tests (first: npx playwright install chromium)
npm run test:report  # writes docs/TEST_REPORT.md
```
Demo accounts (demo only, never use in production): `member@gym.local / Member12345`, `admin@gym.local / Admin12345`.

## API
| Method | Path | Who |
|---|---|---|
| POST | /api/auth/register, /api/auth/login, /api/auth/logout | public / any |
| GET, PATCH | /api/me | logged-in |
| POST | /api/me/password | logged-in |
| GET | /api/me/bookings, /api/me/stats, /api/me/waitlist, /api/me/notifications | logged-in |
| POST | /api/me/notifications/read | logged-in |
| GET | /api/plans | public |
| GET | /api/sessions, /api/trainers | logged-in |
| POST | /api/bookings | member |
| DELETE | /api/bookings/:id | owner only (until 2 h before, see docs/CANCEL_POLICY.md) |
| POST | /api/payments {plan_id, amount?} (partial payment from 25% of the price) | member |
| POST | /api/reviews (only for attended classes) | member |
| GET | /api/reviews/trainer/:id | logged-in |
| PATCH | /api/payments/subscription (auto-renew on/off) | member |
| GET | /api/admin/members?status=paid|trial|unpaid, /api/admin/reviews | staff / admin |
| POST, DELETE | /api/waitlist, /api/waitlist/:sessionId | member |
| GET, POST | /api/payments | member (demo payment, no card data) |
| GET | /api/admin/report, /api/admin/options, /api/admin/sessions, /api/admin/sessions/:id/roster | staff / admin |
| POST | /api/admin/sessions, /api/admin/sessions/:id/cancel | staff / admin |
| PATCH | /api/admin/bookings/:id (attended / no_show) | staff / admin |

## Week 12 update

Schema changed. If you already have a database run again:

```
npm install
npm run db:setup   # erases old data
npm run db:seed
npm test
```

See docs/WEEK12.md, docs/CANCEL_POLICY.md and docs/TEST_REPORT.md.

## Week 13 update

Schema changed again (table `reviews`, column `members.auto_renew`). Run `npm run db:setup` and `npm run db:seed` once more. See docs/WEEK13.md.
