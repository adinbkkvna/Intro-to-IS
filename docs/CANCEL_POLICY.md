# Cancel policy (Week 12)

Based on the survey: "cancel until 2 hours before" scored 3.51 / 5, and 9 students said they could not cancel.

| Who | Rule |
|---|---|
| Member | Can cancel free until 2 hours before the class. Later, or after start: blocked (409). |
| Cancelled booking | Saved with `cancelled_at` and `cancelled_by` (member / staff). Place is freed at once. |
| Waiting list | Only for full classes. When a place is freed, the first valid person is booked automatically and gets a message. People with an expired membership are skipped. |
| Staff | Can cancel a whole class. All bookings are cancelled, every member gets a message, waiting list is cleared. |
| Attendance | After the class staff mark Attended (+10 points) or No-show (-5 points). Only after the start time. |
| Membership | Booking needs a valid membership. New members get 7 days trial. Expired: 402. Renewal: demo payment in the profile. |

Tests: T28-T42 in `tests/week12.test.js`.
