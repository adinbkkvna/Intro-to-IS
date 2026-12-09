# FitZone: Gym Booking System

| | |
|---|---|
| **Lecture time** | 14:00 |
| **Group** | 1 |
| **Team** | cutefairy (team number: 1) |
| **Project name** | Gym Booking System (FitZone) |
| **Course** | Introduction to Information Systems, KBTU |

## Team and contribution
| Student ID | GitHub username | Contribution |
|---|---|---|
| 25B152279 | naimagumar | Backend tests and user flow (97 automated tests), login, password hashing, user roles, security notes |
| 25B152278 | Aizere21 | Languages (English and Russian), class search and filters, student survey and documentation |
| 25B150371 | olzhaib | Ratings and feedback (stars, reviews, trainer ratings), booking, waiting list and manager API |
| 25B152284 | 02est | Partial payment (25%, 50%, 100%), membership status, database schema and demo data |
| 25B150368 | adinbkkvna | Member pages in the frontend (sessions, profile, history, points and badges), browser tests |

Each student committed from their own GitHub account. Files per person: `docs/GITHUB_ROLES.md`.

## What the system does
A website where students of one campus gym see free places in classes live, book and cancel in a few clicks, join a waiting list when a class is full, rate trainers after a class they attended, and pay a membership in full or in part (demo payment, no card data). The manager sees a report: fill rate, no-shows, paid and unpaid members, ratings, and can create or cancel classes and mark who attended.

Stack: Node.js 18+, Express, PostgreSQL, plain HTML, CSS and JavaScript. Passwords are hashed (bcrypt), login uses a signed token in an httpOnly cookie, roles are member, staff and admin.

## How to run
1. Install Node.js 18+ and PostgreSQL. Create an empty database: `createdb gym_site`.
2. `npm install`
3. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET` and the two demo passwords (`DEMO_ADMIN_PASSWORD`, `DEMO_MEMBER_PASSWORD`). Never commit `.env`.
4. `npm run db:setup` creates the tables. `npm run db:seed` loads the demo data from `seed/`.
5. `npm start`, then open http://localhost:3000. Demo accounts: `admin@gym.local` and `member@gym.local` with the passwords you set in `.env`.
6. `npm test` runs 97 automated tests. `npm run test:ui` runs 18 browser tests (needs `npx playwright install chromium`).

## Status of the 4 demo components
| Component | Status | Where |
|---|---|---|
| 5+ functions | Done: register and login, see classes, book, cancel (free until 2 hours before), waiting list with automatic booking, trainer ratings and reviews, pay in full or in part, points, levels and badges, notifications | `src/routes/`, `public/` |
| Multi-language | Done: English and Russian, switch EN / RU in the top bar, the choice is remembered | `public/js/i18n.js` |
| Search | Done: search box on the Classes page (class, trainer or room) plus filters by class, trainer, time of day and free places | `public/js/filters.js` |
| Admin panel | Done: manager report, members by payment status, feedback with low ratings, create, edit, delete (only without bookings) and cancel classes, mark attended or no-show, search in the members table | `public/admin.html`, `public/manage.html`, `src/routes/admin.js` |

Payments are a demo: no real money and no card data. Known limits: no mobile app, no real payment provider yet.

## Documents (`docs/`)
[Aim and objectives](docs/AIM_OBJECTIVES.md) · [Competitors and SWOT](docs/COMPETITORS_SWOT.md) · [Use-case diagram](docs/USE_CASE.md) · [ER diagram](docs/ER_DIAGRAM.md) · [Survey results](docs/survey-results.md) · [Cancel policy](docs/CANCEL_POLICY.md) · [Test report](docs/TEST_REPORT.md) · [Security notes](SECURITY.md) · [AI usage](AI_USAGE.md)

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

