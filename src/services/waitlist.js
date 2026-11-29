// Waiting list and notifications. Backend: Aiman (Student 1).
// When a place is freed, the first person on the waiting list gets it automatically.
const db = require('../db');

async function notify(memberId, kind, message) {
  await db.query('INSERT INTO notifications (member_id, kind, message) VALUES ($1, $2, $3)',
    [memberId, kind, String(message).slice(0, 200)]);
}

async function sessionLabel(sessionId) {
  const { rows } = await db.query(
    `SELECT c.name || ' on ' || to_char(s.start_time, 'Dy DD Mon HH24:MI') AS label
     FROM sessions s JOIN classes c ON c.class_id = s.class_id WHERE s.session_id = $1`, [sessionId]);
  return rows.length ? rows[0].label : 'a class';
}

// Gives the free place to the first valid person in the queue. Returns the member id or null.
async function promoteFromWaitlist(sessionId) {
  for (let i = 0; i < 20; i++) {
    const { rows } = await db.query(
      `SELECT w.waitlist_id, w.member_id, (m.valid_until >= CURRENT_DATE AND m.status = 'active') AS can_book
       FROM waitlist w JOIN members m ON m.member_id = w.member_id
       WHERE w.session_id = $1 ORDER BY w.created_at, w.waitlist_id LIMIT 1`, [sessionId]);
    if (rows.length === 0) return null;
    const w = rows[0];
    if (w.can_book) {
      try {
        await db.query('INSERT INTO bookings (member_id, session_id) VALUES ($1, $2)', [w.member_id, sessionId]);
      } catch (err) {
        if (err.message === 'This session is full') return null;   // still full: everybody keeps waiting
        // already booked or rule problem: remove this entry and try the next person
        await db.query('DELETE FROM waitlist WHERE waitlist_id = $1', [w.waitlist_id]);
        continue;
      }
      await db.query('DELETE FROM waitlist WHERE waitlist_id = $1', [w.waitlist_id]);
      await notify(w.member_id, 'waitlist', `You got a place in ${await sessionLabel(sessionId)}. See you there!`);
      return w.member_id;
    }
    await db.query('DELETE FROM waitlist WHERE waitlist_id = $1', [w.waitlist_id]);
  }
  return null;
}

module.exports = { notify, sessionLabel, promoteFromWaitlist };
