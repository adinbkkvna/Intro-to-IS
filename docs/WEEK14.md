# Week 14: partial payment, member abilities, user-flow tests

## Partial payment
- The member can pay the full price, half (50%) or a quarter (25%) of a plan. The API accepts any amount from 25% to 100% of the price (`POST /api/payments {plan_id, amount}`).
- Time is added in proportion to the money: half of the price gives half of the days. Two halves give the same time as one full payment (rounding: at most 1 day less).
- An unpaid member who pays only a part can book again at once (T62).
- Payments are a demo: no card data anywhere.

## What a member can do (frontend)
| Ability | Where |
|---|---|
| Sign up, log in, log out | first page, register page |
| See classes, filter by class, trainer, time of day, free places | Classes page |
| Book, cancel (free until 2 hours before), join / leave a waiting list | Classes page, profile |
| See the next class and the list of upcoming classes | Profile |
| Pay in full or in part, turn auto-renew on or off, see PAID / TRIAL / UNPAID | Profile |
| Rate attended classes (1-5 stars, comment) and read trainer reviews | Profile, Trainers page |
| Points, level, weekly streak, badges | Profile |
| Messages (place from waiting list, payments, cancelled class) | Profile |
| Change details and password, see history | Profile |

## Tests
- Backend: T58-T62 partial payment, T63-T64 whole user flow (sign up, trial, book, cancel, book again, pay a part, attendance, rating, points, report; waiting list).
- Frontend: F17-F18. Browser: U12-U13.
- Total: `npm test` 83 tests, `npm run test:ui` 13 tests. Report: `docs/TEST_REPORT.md`.

## Added on Nov 29
- Search box on the Classes page (class, trainer or room) next to the class, trainer, time and free-places filters (`public/js/filters.js`).
- Language switch EN / RU in the top bar (`public/js/i18n.js`). The choice is remembered in the browser.
- The browser code is split by feature: `common.js`, `rating.js`, `payments.js`, `filters.js`, `i18n.js`, `app.js`.
- Tests: 87 automated (backend, Weeks 12-14, frontend) and 15 in a real browser.
