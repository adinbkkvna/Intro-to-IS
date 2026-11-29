# Test report

Generated: 2026-11-29 12:07 UTC. Command: `npm run test:report`

**Result: 87 of 87 tests passed.**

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
| F13 | Frontend | profile page has the subscription block and the rating message area | PASS |
| F14 | Frontend | manager report has the subscriptions table, its filter and the feedback table | PASS |
| F15 | Frontend | stars are drawn with text and CSS, and the rating form limits the comment to 300 | PASS |
| F16 | Frontend | the trainers page script loads reviews from the API | PASS |
| F17 | Frontend | profile has the partial payment choice and the next class card | PASS |
| F18 | Frontend | the class list has filters: class, trainer, time of day, free places | PASS |
| F19 | Frontend | search box and the filters live in filters.js | PASS |
| F20 | Frontend | every page loads all the scripts in the right order | PASS |
| F21 | Frontend | Russian translation: every nav and button text has a Russian version | PASS |
| F22 | Frontend | translation function: words, patterns and unknown text | PASS |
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
| T43 | Week 13 (rating, subscription) | a member who attended a class can rate it, and the review is visible on the trainer | PASS |
| T44 | Week 13 (rating, subscription) | a member who did not attend (booked, no-show, cancelled or never booked) cannot rate | PASS |
| T45 | Week 13 (rating, subscription) | one class can be rated only once | PASS |
| T46 | Week 13 (rating, subscription) | wrong ratings and too long comments are refused | PASS |
| T47 | Week 13 (rating, subscription) | a comment with HTML is stored as plain text (no script can run from it) | PASS |
| T48 | Week 13 (rating, subscription) | the trainer list has an average rating and a review count | PASS |
| T49 | Week 13 (rating, subscription) | rating needs a login and an unknown trainer gives 404 | PASS |
| T50 | Week 13 (rating, subscription) | my bookings show my rating after I rated | PASS |
| T51 | Week 13 (rating, subscription) | subscription status: new member is on trial, paying makes it paid, an ended membership is unpaid | PASS |
| T52 | Week 13 (rating, subscription) | unpaid members cannot book until they pay | PASS |
| T53 | Week 13 (rating, subscription) | auto-renew: needs true or false, and renews an ended subscription with a demo payment | PASS |
| T54 | Week 13 (rating, subscription) | with auto-renew off an ended subscription stays unpaid and nothing is charged | PASS |
| T55 | Week 13 (rating, subscription) | turning auto-renew off keeps the time that is already paid | PASS |
| T56 | Week 13 (rating, subscription) | the manager sees paid and unpaid members; a member is refused | PASS |
| T57 | Week 13 (rating, subscription) | the report counts subscriptions and shows trainer ratings | PASS |
| T58 | Week 14 (partial payment, user flow) | a half payment adds half of the days and is saved with the real amount | PASS |
| T59 | Week 14 (partial payment, user flow) | payment without an amount is the full price (old behaviour stays) | PASS |
| T60 | Week 14 (partial payment, user flow) | too small, too big and wrong amounts are refused | PASS |
| T61 | Week 14 (partial payment, user flow) | two half payments give the same time as one full payment (rounding: at most 1 day less) | PASS |
| T62 | Week 14 (partial payment, user flow) | an unpaid member who pays only a part can book again | PASS |
| T63 | Week 14 (partial payment, user flow) | user flow: sign up, trial, book, cancel, book again, pay, attend, rate, points, profile | PASS |
| T64 | Week 14 (partial payment, user flow) | user flow: a full class sends the member to the waiting list and the place comes back after a cancel | PASS |

## Browser tests (Playwright): 15 of 15 passed

| ID | Test | Result |
|---|---|---|
| U01 | login page opens first and shows the form | PASS |
| U02 | wrong password shows a generic error and stays on the page | PASS |
| U03 | member logs in and sees the class list with Book buttons | PASS |
| U04 | profile shows level, points and badges | PASS |
| U05 | member does not see the manager links, and /manage.html shows no tools | PASS |
| U06 | manager sees Schedule and the report with KPI blocks | PASS |
| U07 | log out returns to the login page | PASS |
| U08 | phone width: no horizontal scroll on the class list | PASS |
| U09 | member rates an attended class with stars and a comment | PASS |
| U10 | a new member sees the TRIAL badge, pays and sees PAID | PASS |
| U11 | manager sees unpaid members and the feedback table | PASS |
| U12 | member pays half of a plan from the profile | PASS |
| U13 | class filters: only free places and a trainer filter change the list | PASS |
| U14 | search box finds classes by name and shows an empty message for nonsense | PASS |
| U15 | language switch: Russian texts appear and stay after reload, EN restores English | PASS |
