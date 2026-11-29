# Week 13: Feedback & Rating, Subscription (paid / unpaid)

## Feedback and rating
- A member rates a class from 1 to 5 stars and may add a comment (300 characters at most).
- Only a member whose booking is **attended** can rate (403 otherwise). One rating per class (409 for a second one).
- Ratings are anonymous on the site. The trainer page shows the average, the number of ratings and the latest reviews.
- The manager report shows the average rating by trainer, the overall rating, the latest feedback and a "low ratings only" filter.
- Comments are drawn with `textContent`, so HTML in a comment cannot run (test T47).

## Subscription status
| Status | Meaning |
|---|---|
| TRIAL | Membership is valid, member never paid (7 days for new members) |
| PAID | Membership is valid and the member paid at least once |
| UNPAID | Membership ended. Booking is blocked (402) until the member pays |

- Profile shows a badge (PAID / TRIAL / UNPAID), the plan, the end date and an **auto-renew** switch.
- Auto-renew on: when the membership has ended, the next visit to the profile or a booking takes a demo payment and extends it.
- Auto-renew off: the paid time stays valid until the end date.
- The manager sees all members with status filters (All / Unpaid / Trial / Paid) and counts in the report.
- Payments are a demo: no card data anywhere.

## Who did what
| Part | Owner |
|---|---|
| `reviews` table, `members.auto_renew`, seed data | Tomiris |
| `/api/reviews`, subscription status, auto-renew, manager endpoints | Aiman |
| Rating and subscription UI, manager tables, tests T43-T57, F13-F16, U09-U11 | Adina |
| Security check: attended-only rule, anonymous reviews, no card data | Naima |
| Feedback evidence from the survey (trainer info 4.18 / 5) | Aizere |

Tests: `npm test` runs 74 tests. Browser tests: `npm run test:ui` (11). Report: `docs/TEST_REPORT.md`.
