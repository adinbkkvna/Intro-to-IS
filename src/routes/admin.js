// Manager report (SIS 9 dashboard data). Only staff and admin. Backend: Aiman (Student 1).
const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notify } = require('../services/waitlist');
const { STATUS_SQL } = require('../services/subscription');


const router = express.Router();
router.use(requireAuth, requireRole('staff', 'admin'));

// GET /api/admin/report  fill rate and no-show for finished sessions in the last 14 days
router.get('/report', async (req, res) => {
  const past = `start_time < NOW() AND start_time >= NOW() - INTERVAL '14 days'`;

  const kpi = await db.query(`
    SELECT COUNT(*)::int AS sessions,
           COALESCE(SUM(active_bookings), 0)::int AS active_bookings,
           COALESCE(SUM(capacity), 0)::int AS capacity,
           ROUND(100.0 * SUM(active_bookings) / NULLIF(SUM(capacity), 0), 0)::int AS fill_rate_pct,
           ROUND(100.0 * SUM(no_shows) / NULLIF(SUM(active_bookings), 0), 0)::int AS no_show_pct,
           COUNT(*) FILTER (WHERE fill_rate_pct < 50 OR no_show_pct > 10)::int AS needing_action,
           COUNT(*) FILTER (WHERE fill_rate_pct >= 90)::int AS almost_full
    FROM v_session_fill WHERE ${past}`);

  const slots = await db.query(`
    SELECT time_slot,
           ROUND(100.0 * SUM(active_bookings) / NULLIF(SUM(capacity), 0), 0)::int AS fill_rate_pct,
           ROUND(100.0 * SUM(no_shows) / NULLIF(SUM(active_bookings), 0), 0)::int AS no_show_pct
    FROM v_session_fill WHERE ${past}
    GROUP BY time_slot ORDER BY time_slot`);

  const actions = await db.query(`
    SELECT start_time, class_name, trainer, fill_rate_pct, no_show_pct,
           CASE WHEN fill_rate_pct < 50 THEN 'LOW FILL' ELSE 'OK' END AS fill_flag,
           CASE WHEN no_show_pct > 10 THEN 'HIGH NO-SHOW' ELSE 'OK' END AS no_show_flag
    FROM v_session_fill
    WHERE ${past} AND (fill_rate_pct < 50 OR no_show_pct > 10)
    ORDER BY fill_rate_pct, no_show_pct DESC NULLS LAST
    LIMIT 8`);

  const byClass = await db.query(`
    SELECT class_name AS name,
           ROUND(100.0 * SUM(active_bookings) / NULLIF(SUM(capacity), 0), 0)::int AS fill_rate_pct,
           ROUND(100.0 * SUM(no_shows) / NULLIF(SUM(active_bookings), 0), 0)::int AS no_show_pct,
           COUNT(*)::int AS sessions
    FROM v_session_fill WHERE ${past} GROUP BY class_name ORDER BY fill_rate_pct DESC NULLS LAST`);

  const byTrainer = await db.query(`
    SELECT trainer AS name,
           ROUND(100.0 * SUM(active_bookings) / NULLIF(SUM(capacity), 0), 0)::int AS fill_rate_pct,
           ROUND(100.0 * SUM(no_shows) / NULLIF(SUM(active_bookings), 0), 0)::int AS no_show_pct,
           COUNT(*)::int AS sessions
    FROM v_session_fill WHERE ${past} GROUP BY trainer ORDER BY fill_rate_pct DESC NULLS LAST`);

  // money (demo payments of the last 30 days) by plan
  const revenue = await db.query(`
    SELECT COALESCE(p.name, 'Other') AS plan, COUNT(*)::int AS payments, COALESCE(SUM(pay.amount), 0)::float AS amount
    FROM payments pay LEFT JOIN membership_plans p ON p.plan_id = pay.plan_id
    WHERE pay.status = 'paid' AND pay.paid_at >= NOW() - INTERVAL '30 days'
    GROUP BY p.name ORDER BY amount DESC`);
  const revenueTotal = revenue.rows.reduce((a, r) => a + r.amount, 0);

  // cancellations of finished sessions in the last 14 days, and open waiting lists
  const canc = await db.query(`
    SELECT COUNT(*) FILTER (WHERE b.status = 'cancelled')::int AS cancelled, COUNT(*)::int AS total
    FROM bookings b JOIN sessions s ON s.session_id = b.session_id
    WHERE s.start_time < NOW() AND s.start_time >= NOW() - INTERVAL '14 days' AND NOT s.is_cancelled`);
  const wl = await db.query(`
    SELECT COUNT(*)::int AS waiting, COUNT(DISTINCT w.session_id)::int AS sessions
    FROM waitlist w JOIN sessions s ON s.session_id = w.session_id WHERE s.start_time > NOW()`);
  const c = canc.rows[0];

  // ratings by trainer (Week 13) and subscription counts
  const ratings = await db.query(`
    SELECT t.full_name AS name, ROUND(AVG(r.rating), 1)::float AS avg_rating, COUNT(r.*)::int AS reviews
    FROM trainers t LEFT JOIN reviews r ON r.trainer_id = t.trainer_id GROUP BY t.trainer_id, t.full_name`);
  const rmap = Object.fromEntries(ratings.rows.map((r) => [r.name, r]));
  byTrainer.rows.forEach((t) => { const r = rmap[t.name] || {}; t.avg_rating = r.avg_rating === undefined ? null : r.avg_rating; t.reviews = r.reviews || 0; });
  const subs = await db.query(`
    SELECT ${STATUS_SQL} AS st, COUNT(*)::int AS n FROM members m WHERE m.role = 'member' GROUP BY 1`);
  const subscriptions = { paid: 0, trial: 0, unpaid: 0, inactive: 0 };
  subs.rows.forEach((r) => { subscriptions[r.st] = r.n; });
  const overall = await db.query('SELECT ROUND(AVG(rating), 1)::float AS avg, COUNT(*)::int AS n FROM reviews');

  res.json({
    subscriptions, ratings: overall.rows[0],
    kpi: kpi.rows[0], by_time_slot: slots.rows, action_list: actions.rows, target_fill_pct: 70,
    by_class: byClass.rows, by_trainer: byTrainer.rows,
    revenue: { total: Math.round(revenueTotal), by_plan: revenue.rows },
    cancellations: { cancelled: c.cancelled, total: c.total, rate_pct: c.total ? Math.round(100 * c.cancelled / c.total) : 0 },
    waitlist: wl.rows[0],
  });
});

// GET /api/admin/members?status=paid|trial|unpaid  members with their subscription status
router.get('/members', async (req, res) => {
  const want = req.query.status;
  if (want !== undefined && !['paid', 'trial', 'unpaid', 'inactive'].includes(want)) return res.status(400).json({ error: 'Unknown status' });
  const { rows } = await db.query(
    `SELECT * FROM (
       SELECT m.member_id, m.full_name, m.email, p.name AS plan, to_char(m.valid_until, 'YYYY-MM-DD') AS valid_until, m.auto_renew,
              ${STATUS_SQL} AS subscription_status
       FROM members m JOIN membership_plans p ON p.plan_id = m.plan_id WHERE m.role = 'member') x
     WHERE ($1::text IS NULL OR subscription_status = $1)
     ORDER BY CASE subscription_status WHEN 'unpaid' THEN 0 WHEN 'trial' THEN 1 ELSE 2 END, valid_until, full_name LIMIT 100`, [want || null]);
  res.json({ members: rows });
});

// GET /api/admin/reviews  latest feedback, low ratings first when ?low=1
router.get('/reviews', async (req, res) => {
  const { rows } = await db.query(
    `SELECT r.review_id, r.rating, r.comment, r.created_at, t.full_name AS trainer, c.name AS class_name
     FROM reviews r JOIN trainers t ON t.trainer_id = r.trainer_id
     JOIN sessions s ON s.session_id = r.session_id JOIN classes c ON c.class_id = s.class_id
     WHERE ($1::boolean IS NOT TRUE OR r.rating <= 2)
     ORDER BY r.created_at DESC, r.review_id DESC LIMIT 15`, [req.query.low === '1']);
  res.json({ reviews: rows });
});

// ---------- Schedule management (Week 12) ----------
const TIME_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/;

// GET /api/admin/options  lists for the "new class" form
router.get('/options', async (req, res) => {
  const [classes, trainers, rooms] = await Promise.all([
    db.query('SELECT class_id, name FROM classes ORDER BY name'),
    db.query('SELECT trainer_id, full_name FROM trainers ORDER BY full_name'),
    db.query('SELECT room_id, name, capacity FROM rooms ORDER BY name'),
  ]);
  res.json({ classes: classes.rows, trainers: trainers.rows, rooms: rooms.rows });
});

// GET /api/admin/sessions?scope=upcoming|past   upcoming (next 14 days) or finished (last 14 days)
router.get('/sessions', async (req, res) => {
  const past = req.query.scope === 'past';
  const { rows } = await db.query(`
    SELECT s.session_id, s.class_id, s.trainer_id, s.room_id, EXTRACT(EPOCH FROM (s.end_time - s.start_time))::int / 60 AS minutes,
           c.name AS class_name, t.full_name AS trainer, r.name AS room, s.start_time, s.capacity, s.is_cancelled,
           COUNT(b.*) FILTER (WHERE b.status <> 'cancelled')::int AS booked,
           COUNT(b.*) FILTER (WHERE b.status = 'booked')::int AS pending,
           (SELECT COUNT(*) FROM waitlist w WHERE w.session_id = s.session_id)::int AS waiting
    FROM sessions s
    JOIN classes c ON c.class_id = s.class_id JOIN trainers t ON t.trainer_id = s.trainer_id JOIN rooms r ON r.room_id = s.room_id
    LEFT JOIN bookings b ON b.session_id = s.session_id
    WHERE ${past ? "s.start_time < NOW() AND s.start_time >= NOW() - INTERVAL '14 days'" : "s.start_time >= NOW() AND s.start_time < NOW() + INTERVAL '14 days'"}
    GROUP BY s.session_id, c.name, t.full_name, r.name
    ORDER BY s.start_time ${past ? 'DESC' : 'ASC'} LIMIT 60`);
  res.json({ sessions: rows });
});

// POST /api/admin/sessions  { class_id, trainer_id, room_id, start_time: "YYYY-MM-DDTHH:MM", duration_min, capacity }
router.post('/sessions', async (req, res) => {
  const b = req.body || {};
  if (![b.class_id, b.trainer_id, b.room_id].every(Number.isInteger)) return res.status(400).json({ error: 'Choose class, trainer and room' });
  if (typeof b.start_time !== 'string' || !TIME_RE.test(b.start_time)) return res.status(400).json({ error: 'Enter the start time' });
  const duration = b.duration_min === undefined ? 60 : b.duration_min;
  if (!Number.isInteger(duration) || duration < 30 || duration > 180) return res.status(400).json({ error: 'Duration must be 30 to 180 minutes' });
  if (!Number.isInteger(b.capacity) || b.capacity < 1 || b.capacity > 100) return res.status(400).json({ error: 'Capacity must be 1 to 100' });
  const future = await db.query('SELECT ($1::timestamp > NOW()) AS ok', [b.start_time]);
  if (!future.rows[0].ok) return res.status(400).json({ error: 'The start time must be in the future' });
  try {
    const { rows } = await db.query(
      `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
       VALUES ($1, $2, $3, $4::timestamp, $4::timestamp + $5 * INTERVAL '1 minute', $6)
       RETURNING session_id, start_time, end_time, capacity`,
      [b.class_id, b.trainer_id, b.room_id, b.start_time, duration, b.capacity]);
    res.status(201).json({ session: rows[0] });
  } catch (err) {
    if (err.code === 'P0001') return res.status(409).json({ error: err.message });   // room or trainer clash
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown class, trainer or room' });
    throw err;
  }
});

// POST /api/admin/sessions/:id/cancel  cancels the whole class: all bookings are cancelled and everybody is told
router.post('/sessions/:id/cancel', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid session' });
  const s = await db.query(
    `SELECT s.start_time, s.is_cancelled, c.name || ' on ' || to_char(s.start_time, 'Dy DD Mon HH24:MI') AS label
     FROM sessions s JOIN classes c ON c.class_id = s.class_id WHERE s.session_id = $1`, [id]);
  if (s.rows.length === 0) return res.status(404).json({ error: 'Session not found' });
  if (s.rows[0].is_cancelled) return res.status(409).json({ error: 'This class is already cancelled' });
  if (new Date(s.rows[0].start_time) <= new Date()) return res.status(409).json({ error: 'This class has already started' });

  await db.query('UPDATE sessions SET is_cancelled = TRUE WHERE session_id = $1', [id]);
  const hit = await db.query(
    `UPDATE bookings SET status = 'cancelled', cancelled_at = NOW(), cancelled_by = 'staff'
     WHERE session_id = $1 AND status = 'booked' RETURNING member_id`, [id]);
  const waiting = await db.query('DELETE FROM waitlist WHERE session_id = $1 RETURNING member_id', [id]);
  for (const r of hit.rows) await notify(r.member_id, 'class_cancelled', `Sorry, ${s.rows[0].label} was cancelled by the gym.`);
  for (const r of waiting.rows) await notify(r.member_id, 'class_cancelled', `${s.rows[0].label} was cancelled. You were on its waiting list.`);
  res.json({ ok: true, bookings_cancelled: hit.rowCount, waiting_removed: waiting.rowCount });
});

// PATCH /api/admin/sessions/:id  change a class that has not started: class, trainer, room, start_time, duration_min, capacity
router.patch('/sessions/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid session' });
  const b = req.body || {};
  for (const k of ['class_id', 'trainer_id', 'room_id', 'capacity', 'duration_min']) {
    if (b[k] !== undefined && !Number.isInteger(b[k])) return res.status(400).json({ error: 'Invalid ' + k.replace('_', ' ') });
  }
  if (b.start_time !== undefined && (typeof b.start_time !== 'string' || !TIME_RE.test(b.start_time))) return res.status(400).json({ error: 'Enter the start time' });
  if (b.duration_min !== undefined && (b.duration_min < 30 || b.duration_min > 180)) return res.status(400).json({ error: 'Duration must be 30 to 180 minutes' });
  if (b.capacity !== undefined && (b.capacity < 1 || b.capacity > 100)) return res.status(400).json({ error: 'Capacity must be 1 to 100' });

  const cur = await db.query(
    `SELECT s.*, EXTRACT(EPOCH FROM (s.end_time - s.start_time)) / 60 AS minutes,
            (SELECT COUNT(*) FROM bookings b WHERE b.session_id = s.session_id AND b.status IN ('booked', 'attended', 'no_show'))::int AS taken
     FROM sessions s WHERE s.session_id = $1`, [id]);
  if (cur.rows.length === 0) return res.status(404).json({ error: 'Session not found' });
  const o = cur.rows[0];
  if (o.is_cancelled) return res.status(409).json({ error: 'This class was cancelled' });
  if (new Date(o.start_time) <= new Date()) return res.status(409).json({ error: 'This class has already started' });

  const next = {
    class_id: b.class_id ?? o.class_id, trainer_id: b.trainer_id ?? o.trainer_id, room_id: b.room_id ?? o.room_id,
    capacity: b.capacity ?? o.capacity, minutes: b.duration_min ?? Number(o.minutes),
  };
  if (next.capacity < o.taken) return res.status(409).json({ error: `Capacity cannot be lower than the ${o.taken} places already booked` });
  if (b.start_time !== undefined) {
    const future = await db.query('SELECT ($1::timestamp > NOW()) AS ok', [b.start_time]);
    if (!future.rows[0].ok) return res.status(400).json({ error: 'The start time must be in the future' });
  }
  try {
    const { rows } = await db.query(
      `UPDATE sessions SET class_id = $2, trainer_id = $3, room_id = $4, capacity = $5,
              start_time = COALESCE($6::timestamp, start_time),
              end_time = COALESCE($6::timestamp, start_time) + $7 * INTERVAL '1 minute'
       WHERE session_id = $1 RETURNING session_id, class_id, trainer_id, room_id, start_time, end_time, capacity`,
      [id, next.class_id, next.trainer_id, next.room_id, next.capacity, b.start_time ?? null, next.minutes]);
    const changedPlace = ['class_id', 'trainer_id', 'room_id'].some((k) => next[k] !== o[k]);
    const changedTime = b.start_time !== undefined || next.minutes !== Number(o.minutes);
    if (changedPlace || changedTime) {
      const who = await db.query(`SELECT member_id FROM bookings WHERE session_id = $1 AND status = 'booked'`, [id]);
      const label = await db.query(
        `SELECT c.name || ' on ' || to_char(s.start_time, 'Dy DD Mon HH24:MI') AS label
         FROM sessions s JOIN classes c ON c.class_id = s.class_id WHERE s.session_id = $1`, [id]);
      for (const r of who.rows) await notify(r.member_id, 'class_changed', `Your class was changed by the gym. Now: ${label.rows[0].label}.`);
    }
    res.json({ session: rows[0] });
  } catch (err) {
    if (err.code === 'P0001') return res.status(409).json({ error: err.message });   // room or trainer clash
    if (err.code === '23503') return res.status(400).json({ error: 'Unknown class, trainer or room' });
    throw err;
  }
});

// DELETE /api/admin/sessions/:id  deletes a class only if nobody ever booked it (otherwise cancel it instead)
router.delete('/sessions/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid session' });
  const s = await db.query(
    `SELECT (SELECT COUNT(*) FROM bookings WHERE session_id = $1)::int AS bookings,
            (SELECT COUNT(*) FROM waitlist WHERE session_id = $1)::int AS waiting,
            (SELECT COUNT(*) FROM reviews WHERE session_id = $1)::int AS reviews
     FROM sessions WHERE session_id = $1`, [id]);
  if (s.rows.length === 0) return res.status(404).json({ error: 'Session not found' });
  const x = s.rows[0];
  if (x.bookings + x.waiting + x.reviews > 0) return res.status(409).json({ error: 'This class has bookings. Cancel it instead of deleting it' });
  await db.query('DELETE FROM sessions WHERE session_id = $1', [id]);
  res.json({ ok: true });
});

// GET /api/admin/sessions/:id/roster  who booked this class
router.get('/sessions/:id/roster', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid session' });
  const { rows } = await db.query(
    `SELECT b.booking_id, b.status, m.full_name, m.email FROM bookings b JOIN members m ON m.member_id = b.member_id
     WHERE b.session_id = $1 AND b.status <> 'cancelled' ORDER BY m.full_name`, [id]);
  res.json({ roster: rows });
});

// PATCH /api/admin/bookings/:id  { status: "attended" | "no_show" }  only after the class has started
router.patch('/bookings/:id', async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body && req.body.status;
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid booking' });
  if (!['attended', 'no_show'].includes(status)) return res.status(400).json({ error: 'Status must be attended or no_show' });
  const b = await db.query(
    `SELECT b.status, s.start_time FROM bookings b JOIN sessions s ON s.session_id = b.session_id WHERE b.booking_id = $1`, [id]);
  if (b.rows.length === 0) return res.status(404).json({ error: 'Booking not found' });
  if (b.rows[0].status === 'cancelled') return res.status(409).json({ error: 'This booking was cancelled' });
  if (new Date(b.rows[0].start_time) > new Date()) return res.status(409).json({ error: 'The class has not started yet' });
  await db.query('UPDATE bookings SET status = $2 WHERE booking_id = $1', [id, status]);
  res.json({ ok: true, status });
});

module.exports = router;
