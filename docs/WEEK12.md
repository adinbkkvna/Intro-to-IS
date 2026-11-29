# Week 12 plan: done

| Feature | Where | Owner |
|---|---|---|
| Cancelling logic, 2-hour rule | `src/routes/booking.js`, T25, T28, T31 | Aiman |
| Waiting list and notifications | `src/services/waitlist.js`, `db/schema.sql` | Aiman, Tomiris |
| Membership validity and demo payments | `src/routes/payments.js` | Aiman, Naima (no card data) |
| Gamification: points, levels, streak, badges | `src/services/gamification.js` | Aiman |
| User page / profile | `public/profile.html`, `public/js/app.js` | Adina |
| Manager schedule and attendance | `public/manage.html`, `src/routes/admin.js` | Adina, Aiman |
| Extended report (by class, trainer, revenue, cancellations) | `public/admin.html` | Aizere, Adina |
| Tests: backend T01-T42, frontend F00-F12, browser U01-U08 | `tests/` | Adina |

Gamification: +10 attended, -5 no-show. Levels: Bronze 0, Silver 50, Gold 150, Platinum 300.
Badges: First class, Regular (5), Champion (10), Early bird (3 at 07:00), Evening regular (5), On a streak (3 weeks).

Limits: payments are a simulation. Google login and 2FA are not done yet.
