# Security notes (Naima)

| Risk | What we do | Test |
|---|---|---|
| Stolen database | Passwords stored as bcrypt hashes, never as text | T07 |
| Weak passwords | At least 8 characters, a letter and a digit, max 72 | T03, T04 |
| Guessing which emails exist | Same message "Invalid email or password" for wrong email and wrong password | T09, T10 |
| Brute force | Login rate limit (10 tries per 15 minutes per IP) | manual |
| Stolen token via script (XSS) | JWT in an HttpOnly cookie; frontend uses textContent, helmet CSP | T08 |
| CSRF | SameSite=Strict cookie + JSON-only for changes (415 otherwise) | manual |
| SQL injection | Only parameterized queries ($1, $2) | T11 |
| Forged login | Token signed with JWT_SECRET; role is re-read from the database | T13 |
| Access to other people's data | Role check (member / staff / admin); owner check on cancel | T12, T14, T24 |
| Secrets in GitHub | `.env` is in `.gitignore`; only `.env.example` is committed | review |

Known limits (to say honestly): no email verification, no password reset yet, no HTTPS on localhost (use HTTPS when deployed and set cookie `secure`).

## Week 12 notes

- Payments are a demo: the server reads only `plan_id`. There are no card columns in the database (tested, T38) and no card fields in the pages (tested, F12).
- Staff-only actions (create or cancel class, attendance) check the role in the database on every request (T33).
- Cancel and attendance rules are enforced on the server, not only in the buttons.

## Week 13 notes

- Ratings: the server checks that the booking is `attended` and that the rating is an integer from 1 to 5. A member cannot rate for someone else (the member id comes from the login token).
- Reviews do not expose member ids or names (T43).
- Manager endpoints for members and feedback are staff/admin only (T56, T57).
