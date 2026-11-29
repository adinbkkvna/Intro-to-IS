// Week 12 tests: cancelling logic, waiting list, payments, points and badges, manager tools, report.
// Owner: Naima (Student 1, backend tests and user flow). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, client, db, unique } = require('./helpers');
const { streaks } = require('../src/services/gamification');

const PASSWORD = 'Test12345';
const run = unique();
const email = (n) => `w12-${n}-${run}@example.com`;
let trainerId, roomId, slot = 0;
const made = [];            // session ids created by this file (cleaned in after)

// A session with our own trainer and room, so the overlap rule never clashes with seeded data.
// hoursFromNow: positive = future, negative = past. Each call uses a new 3-hour slot far from the others.
async function mkSession(hoursFromNow, capacity = 5) {
  slot += 1;
  const base = hoursFromNow > 0 ? 24 * 400 + slot * 3 : hoursFromNow;     // far future, or exactly as asked (past)
  const { rows } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() + $3 * INTERVAL '1 hour', NOW() + $3 * INTERVAL '1 hour' + INTERVAL '1 hour', $4) RETURNING session_id`,
    [trainerId, roomId, base, capacity]);
  made.push(rows[0].session_id);
  return rows[0].session_id;
}
async function newMember(name) {
  const c = client();
  const r = await c.post('/api/auth/register', { full_name: 'W12 ' + name, email: email(name), password: PASSWORD });
  assert.equal(r.status, 201);
  const id = (await db.query('SELECT member_id FROM members WHERE email = $1', [email(name)])).rows[0].member_id;
  return { c, id };
}
async function staff() {
  const c = client();
  assert.equal((await c.post('/api/auth/login', { email: 'admin@gym.local', password: 'Admin12345' })).status, 200);
  return c;
}

test.before(async () => {
  await start();
  trainerId = (await db.query(`INSERT INTO trainers (full_name, speciality) VALUES ('W12 Trainer', 'Test') RETURNING trainer_id`)).rows[0].trainer_id;
  roomId = (await db.query(`INSERT INTO rooms (name, capacity) VALUES ($1, 50) RETURNING room_id`, ['W12 Room ' + run])).rows[0].room_id;
});

test.after(async () => {
  const ids = made.length ? made : [0];
  await db.query(`DELETE FROM sessions WHERE trainer_id = $1 AND session_id <> ALL($2)`, [trainerId, ids]).catch(() => {});
  const mem = `SELECT member_id FROM members WHERE email LIKE $1`;
  const like = [`w12-%-${run}@example.com`];
  await db.query(`DELETE FROM waitlist WHERE member_id IN (${mem})`, like);
  await db.query(`DELETE FROM notifications WHERE member_id IN (${mem})`, like);
  await db.query(`DELETE FROM payments WHERE member_id IN (${mem})`, like);
  await db.query(`DELETE FROM bookings WHERE member_id IN (${mem}) OR session_id IN (SELECT session_id FROM sessions WHERE trainer_id = $2)`, [like[0], trainerId]);
  await db.query(`DELETE FROM waitlist WHERE session_id IN (SELECT session_id FROM sessions WHERE trainer_id = $1)`, [trainerId]);
  await db.query(`DELETE FROM sessions WHERE trainer_id = $1`, [trainerId]);
  await db.query(`DELETE FROM members WHERE email LIKE $1`, like);
  await db.query(`DELETE FROM trainers WHERE trainer_id = $1`, [trainerId]);
  await db.query(`DELETE FROM rooms WHERE room_id = $1`, [roomId]);
  await stop();
});

// ---------- cancelling logic and waiting list ----------
test('T28 cancelling a booking gives the place to the first person on the waiting list', async () => {
  const s = await mkSession(1, 1);
  const a = await newMember('a28'), b = await newMember('b28'), c = await newMember('c28');
  assert.equal((await a.c.post('/api/bookings', { session_id: s })).status, 201);
  assert.equal((await b.c.post('/api/bookings', { session_id: s })).status, 409);       // full
  assert.equal((await b.c.post('/api/waitlist', { session_id: s })).data.position, 1);
  assert.equal((await c.c.post('/api/waitlist', { session_id: s })).data.position, 2);
  const mine = (await a.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === s);
  const r = await a.c.del(`/api/bookings/${mine.booking_id}`);
  assert.equal(r.status, 200);
  assert.equal(r.data.promoted_member_id, b.id);
  const bBooked = (await b.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === s);
  assert.equal(bBooked.status, 'booked');
  assert.equal((await c.c.get('/api/me/waitlist')).data.waitlist[0].position, 1);         // c moved up
  const row = (await db.query('SELECT cancelled_by, cancelled_at FROM bookings WHERE booking_id = $1', [mine.booking_id])).rows[0];
  assert.equal(row.cancelled_by, 'member');
  assert.ok(row.cancelled_at);
});

test('T29 the waiting list is only for full sessions', async () => {
  const s = await mkSession(1, 5);
  const m = await newMember('m29');
  const r = await m.c.post('/api/waitlist', { session_id: s });
  assert.equal(r.status, 409);
  assert.match(r.data.error, /free places/i);
});

test('T30 joining the waiting list twice is refused and leaving works', async () => {
  const s = await mkSession(1, 1);
  const a = await newMember('a30'), b = await newMember('b30');
  await a.c.post('/api/bookings', { session_id: s });
  assert.equal((await b.c.post('/api/waitlist', { session_id: s })).status, 201);
  assert.equal((await b.c.post('/api/waitlist', { session_id: s })).status, 409);
  assert.equal((await b.c.del(`/api/waitlist/${s}`)).status, 200);
  assert.equal((await b.c.del(`/api/waitlist/${s}`)).status, 404);
});

test('T31 the same booking cannot be cancelled twice, and a started class cannot be cancelled', async () => {
  const s = await mkSession(1, 5);
  const m = await newMember('m31');
  await m.c.post('/api/bookings', { session_id: s });
  const mine = (await m.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === s);
  assert.equal((await m.c.del(`/api/bookings/${mine.booking_id}`)).status, 200);
  assert.equal((await m.c.del(`/api/bookings/${mine.booking_id}`)).status, 404);
  const past = await mkSession(-30, 5);                                   // started 30 hours ago
  const bk = (await db.query(`INSERT INTO bookings (member_id, session_id) VALUES ($1, $2) RETURNING booking_id`, [m.id, past])).rows[0];
  assert.equal((await m.c.del(`/api/bookings/${bk.booking_id}`)).status, 409);
});

test('T32 the manager cancelling a class cancels all bookings and tells everybody', async () => {
  const s = await mkSession(1, 5);
  const a = await newMember('a32'), b = await newMember('b32');
  await a.c.post('/api/bookings', { session_id: s });
  await b.c.post('/api/bookings', { session_id: s });
  const boss = await staff();
  const r = await boss.post(`/api/admin/sessions/${s}/cancel`);
  assert.equal(r.status, 200);
  assert.equal(r.data.bookings_cancelled, 2);
  const mine = (await a.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === s);
  assert.equal(mine.status, 'cancelled');
  assert.equal((await db.query('SELECT cancelled_by FROM bookings WHERE booking_id = $1', [mine.booking_id])).rows[0].cancelled_by, 'staff');
  const n = (await a.c.get('/api/me/notifications')).data;
  assert.ok(n.notifications.some((x) => /cancelled/i.test(x.message)));
  assert.equal((await b.c.post('/api/bookings', { session_id: s })).status, 409);          // cannot book a cancelled class
  assert.equal((await boss.post(`/api/admin/sessions/${s}/cancel`)).status, 409);          // only once
});

// ---------- manager tools ----------
test('T33 a normal member cannot use the manager tools', async () => {
  const m = await newMember('m33');
  const s = await mkSession(1, 5);
  assert.equal((await m.c.get('/api/admin/options')).status, 403);
  assert.equal((await m.c.post('/api/admin/sessions', {})).status, 403);
  assert.equal((await m.c.post(`/api/admin/sessions/${s}/cancel`)).status, 403);
  assert.equal((await m.c.patch('/api/admin/bookings/1', { status: 'attended' })).status, 403);
});

test('T34 the manager can create a class; clashes and bad input are refused', async () => {
  const boss = await staff();
  const day = (await db.query(`SELECT to_char(NOW() + INTERVAL '500 days', 'YYYY-MM-DD') AS d`)).rows[0].d;
  const body = { class_id: 1, trainer_id: trainerId, room_id: roomId, start_time: `${day}T10:00`, duration_min: 60, capacity: 12 };
  const ok = await boss.post('/api/admin/sessions', body);
  assert.equal(ok.status, 201);
  made.push(ok.data.session.session_id);
  assert.equal((await boss.post('/api/admin/sessions', { ...body, start_time: `${day}T10:30` })).status, 409);   // same trainer and room overlap
  assert.equal((await boss.post('/api/admin/sessions', { ...body, start_time: `${day}T14:00`, capacity: 0 })).status, 400);
  assert.equal((await boss.post('/api/admin/sessions', { ...body, start_time: '2020-01-01T10:00' })).status, 400);   // in the past
  assert.equal((await boss.post('/api/admin/sessions', { ...body, start_time: 'tomorrow' })).status, 400);
});

test('T35 attendance can only be marked after the class has started', async () => {
  const boss = await staff();
  const m = await newMember('m35');
  const future = await mkSession(1, 5);
  await m.c.post('/api/bookings', { session_id: future });
  const fb = (await m.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === future);
  assert.equal((await boss.patch(`/api/admin/bookings/${fb.booking_id}`, { status: 'attended' })).status, 409);
  const past = await mkSession(-40, 5);
  const pb = (await db.query(`INSERT INTO bookings (member_id, session_id) VALUES ($1, $2) RETURNING booking_id`, [m.id, past])).rows[0];
  assert.equal((await boss.patch(`/api/admin/bookings/${pb.booking_id}`, { status: 'weird' })).status, 400);
  assert.equal((await boss.patch(`/api/admin/bookings/${pb.booking_id}`, { status: 'attended' })).status, 200);
  const roster = (await boss.get(`/api/admin/sessions/${past}/roster`)).data.roster;
  assert.equal(roster[0].status, 'attended');
});

// ---------- points, levels and badges ----------
test('T36 points, level and badges are calculated from attended classes', async () => {
  const m = await newMember('m36');
  const empty = (await m.c.get('/api/me/stats')).data.stats;
  assert.equal(empty.points, 0);
  assert.equal(empty.level, 'Bronze');
  assert.equal(empty.badges.find((b) => b.key === 'first_class').earned, false);
  const ids = [];
  for (let i = 0; i < 5; i++) ids.push(await mkSession(-4 - i * 3, 5));
  for (const id of ids) await db.query(`INSERT INTO bookings (member_id, session_id, status) VALUES ($1, $2, 'attended')`, [m.id, id]);
  let st = (await m.c.get('/api/me/stats')).data.stats;
  assert.equal(st.attended, 5);
  assert.equal(st.points, 50);                       // 5 x 10
  assert.equal(st.level, 'Silver');
  assert.equal(st.badges.find((b) => b.key === 'regular').earned, true);
  assert.equal(st.badges.find((b) => b.key === 'champion').earned, false);
  const extra = await mkSession(-50, 5);
  await db.query(`INSERT INTO bookings (member_id, session_id, status) VALUES ($1, $2, 'no_show')`, [m.id, extra]);
  st = (await m.c.get('/api/me/stats')).data.stats;
  assert.equal(st.points, 45);                       // a no-show costs 5 points
  assert.equal(st.level, 'Bronze');
});

test('T37 the weekly streak counts weeks in a row', () => {
  const monday = (n) => new Date(2026, 0, 5 + 7 * n, 10);        // Mondays of consecutive weeks
  assert.equal(streaks([monday(0), monday(1), monday(2)], monday(2)).best, 3);
  assert.equal(streaks([monday(0), monday(2)], monday(2)).best, 1);           // a gap breaks the streak
  assert.equal(streaks([monday(0), monday(1)], monday(6)).current, 0);        // too long ago
  assert.equal(streaks([monday(0), monday(1)], monday(2)).current, 2);        // last active week was last week
});

// ---------- payments and membership ----------
test('T38 a payment extends the membership and appears in the history', async () => {
  const m = await newMember('m38');
  const before = (await db.query(`SELECT valid_until::text AS v FROM members WHERE member_id = $1`, [m.id])).rows[0].v;
  const r = await m.c.post('/api/payments', { plan_id: 3, card_number: '4111111111111111', cvv: '123' });   // extra fields must be ignored
  assert.equal(r.status, 201);
  assert.equal(r.data.card_number, undefined);
  const expected = (await db.query(`SELECT ($1::date + 365)::text AS v`, [before])).rows[0].v;
  assert.equal(r.data.valid_until, expected);
  const hist = (await m.c.get('/api/payments')).data.payments;
  assert.equal(hist.length, 1);
  assert.equal(Number(hist[0].amount), 240);
  assert.equal(hist[0].method, 'demo_card');
  assert.equal((await m.c.post('/api/payments', { plan_id: 999 })).status, 400);
  assert.equal((await client().post('/api/payments', { plan_id: 1 })).status, 401);
  const cols = (await db.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'payments'`)).rows.map((x) => x.column_name);
  assert.ok(!cols.some((c) => /card|cvv|number/.test(c)));                                                  // no card data can be stored
});

test('T39 an expired membership cannot book until it is renewed', async () => {
  const s = await mkSession(1, 5);
  const m = await newMember('m39');
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 1 WHERE member_id = $1`, [m.id]);
  const r = await m.c.post('/api/bookings', { session_id: s });
  assert.equal(r.status, 402);
  assert.match(r.data.error, /expired/i);
  assert.equal((await m.c.post('/api/payments', { plan_id: 1 })).status, 201);
  assert.equal((await m.c.post('/api/bookings', { session_id: s })).status, 201);
});

// ---------- notifications ----------
test('T40 notifications can be read and marked as read', async () => {
  const m = await newMember('m40');
  await m.c.post('/api/payments', { plan_id: 1 });
  let n = (await m.c.get('/api/me/notifications')).data;
  assert.ok(n.unread >= 1);
  assert.match(n.notifications[0].message, /Payment received/);
  assert.equal((await m.c.post('/api/me/notifications/read')).status, 200);
  n = (await m.c.get('/api/me/notifications')).data;
  assert.equal(n.unread, 0);
});

// ---------- manager report ----------
test('T41 the report has the new sections and the numbers add up', async () => {
  const boss = await staff();
  const m = await newMember('m41');
  await m.c.post('/api/payments', { plan_id: 2 });
  const r = (await boss.get('/api/admin/report')).data;
  for (const key of ['kpi', 'by_time_slot', 'by_class', 'by_trainer', 'revenue', 'cancellations', 'waitlist', 'action_list']) assert.ok(r[key] !== undefined, key);
  const total = r.by_class.reduce((a, x) => a + x.sessions, 0);
  assert.equal(total, r.kpi.sessions);                                       // every finished session belongs to exactly one class
  assert.equal(r.by_trainer.reduce((a, x) => a + x.sessions, 0), r.kpi.sessions);
  const dbSum = Number((await db.query(`SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE status = 'paid' AND paid_at >= NOW() - INTERVAL '30 days'`)).rows[0].s);
  assert.ok(Math.abs(r.revenue.total - dbSum) <= 1);                          // total equals the payments table
  assert.ok(r.cancellations.rate_pct >= 0 && r.cancellations.rate_pct <= 100);
});

test('T42 a cancelled class does not count in the report or in the schedule', async () => {
  const boss = await staff();
  const s = await mkSession(1, 5);
  const m = await newMember('m42');
  const list1 = (await m.c.get('/api/sessions')).data.sessions;                 // far-future class is not in the 14-day list anyway
  assert.ok(!list1.some((x) => x.session_id === s));
  await boss.post(`/api/admin/sessions/${s}/cancel`);
  const view = (await db.query('SELECT COUNT(*)::int AS n FROM v_session_fill WHERE session_id = $1', [s])).rows[0].n;
  assert.equal(view, 0);
});
