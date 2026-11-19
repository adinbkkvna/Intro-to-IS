# Test report

Generated: 2026-11-19 06:06 UTC. Command: `npm run test:report`

**Result: 55 of 55 tests passed.**

| ID | Area | Test | Result |
|---|---|---|---|
| F00 | Frontend | the old /login.html link redirects to the login page | PASS |
| F01 | Frontend | every page is served with status 200 and is HTML | PASS |
| F02 | Frontend | every page loads app.js and the stylesheet, and both files exist | PASS |
| F03 | Frontend | every page has data-page, a nav container, a title and no inline script | PASS |
| F04 | Frontend | app.js never uses innerHTML, eval or document.write (XSS defence) | PASS |
| F05 | Frontend | profile page has all blocks of the user page | PASS |
| F06 | Frontend | manager page has the create form, the class table and the attendance list | PASS |
| F07 | Frontend | manager report page has KPI blocks, by-class, by-trainer and revenue | PASS |
| F08 | Frontend | stylesheet keeps the black and red theme | PASS |
| F09 | Frontend | the page script has client routes for all pages | PASS |
| F10 | Frontend | login form has email and password fields with correct types | PASS |
| F11 | Frontend | server sends security headers with the pages (CSP, no sniffing) | PASS |
| F12 | Frontend | payment UI never asks for card data | PASS |
| T01 | Backend | health check works | PASS |
| T02 | Backend | registration succeeds and never returns the password hash | PASS |
| T03 | Backend | weak password is rejected | PASS |
| T04 | Backend | password without a digit is rejected | PASS |
| T05 | Backend | invalid email is rejected | PASS |
| T06 | Backend | duplicate email is rejected | PASS |
| T07 | Backend | the password is stored as a bcrypt hash, not as text | PASS |
| T08 | Backend | login with the right password sets an httpOnly cookie | PASS |
| T09 | Backend | wrong password gives a generic error | PASS |
| T10 | Backend | unknown email gives the same generic error | PASS |
| T11 | Backend | SQL injection in the email field does not work | PASS |
| T12 | Backend | protected pages need login | PASS |
| T13 | Backend | a forged or broken token is rejected | PASS |
| T14 | Backend | a normal member cannot open the manager report | PASS |
| T15 | Backend | the manager can open the report | PASS |
| T16 | Backend | logout removes access | PASS |
| T17 | Backend | profile can be updated | PASS |
| T18 | Backend | password change needs the current password and then works | PASS |
| T19 | Backend | a member can book a session | PASS |
| T20 | Backend | the same session cannot be booked twice | PASS |
| T21 | Backend | cancel and re-book works (the Task 9 defect stays fixed) | PASS |
| T22 | Backend | a full session cannot be booked | PASS |
| T23 | Backend | an inactive member cannot book | PASS |
| T24 | Backend | one member cannot cancel the booking of another member | PASS |
| T25 | Backend | cancelling is closed 2 hours before the class | PASS |
| T26 | Backend | trainer profiles need login and return a list | PASS |
| T27 | Backend | the first page is the login page | PASS |
| T28 | Week 12 (backend) | cancelling a booking gives the place to the first person on the waiting list | PASS |
| T29 | Week 12 (backend) | the waiting list is only for full sessions | PASS |
| T30 | Week 12 (backend) | joining the waiting list twice is refused and leaving works | PASS |
| T31 | Week 12 (backend) | the same booking cannot be cancelled twice, and a started class cannot be cancelled | PASS |
| T32 | Week 12 (backend) | the manager cancelling a class cancels all bookings and tells everybody | PASS |
| T33 | Week 12 (backend) | a normal member cannot use the manager tools | PASS |
| T34 | Week 12 (backend) | the manager can create a class; clashes and bad input are refused | PASS |
| T35 | Week 12 (backend) | attendance can only be marked after the class has started | PASS |
| T36 | Week 12 (backend) | points, level and badges are calculated from attended classes | PASS |
| T37 | Week 12 (backend) | the weekly streak counts weeks in a row | PASS |
| T38 | Week 12 (backend) | a payment extends the membership and appears in the history | PASS |
| T39 | Week 12 (backend) | an expired membership cannot book until it is renewed | PASS |
| T40 | Week 12 (backend) | notifications can be read and marked as read | PASS |
| T41 | Week 12 (backend) | the report has the new sections and the numbers add up | PASS |
| T42 | Week 12 (backend) | a cancelled class does not count in the report or in the schedule | PASS |

Browser tests (U01-U08) run separately: `npm run test:ui`.
