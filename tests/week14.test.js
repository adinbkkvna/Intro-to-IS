// Week 14 tests: partial payment and the whole member user flow from sign-up to rating.
// Owner: Naima (Student 1, backend tests and user flow). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, client, db, unique } = require('./helpers');

const run = unique();
const email = (n) => `w14-${n}-${run}@example.com`;
let trainerId, roomId;

async function newMember(name) {
  const c = client();
  assert.equal((await c.post('/api/auth/register', { full_name: 'W14 ' + name, email: email(name), password: 'Test12345' })).status, 201);
  const id = (await db.query('SELECT member_id FROM members WHERE email = $1', [email(name)])).rows[0].member_id;
  return { c, id };
}

test.before(async () => {
  await start();
  trainerId = (await db.query(`INSERT INTO trainers (full_name, speciality) VALUES ('W14 Trainer', 'Test') RETURNING trainer_id`)).rows[0].trainer_id;
  roomId = (await db.query(`INSERT INTO rooms (name, capacity) VALUES ($1, 50) RETURNING room_id`, ['W14 Room ' + run])).rows[0].room_id;
});

test.after(async () => {
  const like = `w14-%-${run}@example.com`;
  const mem = `SELECT member_id FROM members WHERE email LIKE $1`;
  await db.query(`DELETE FROM reviews WHERE trainer_id = $1`, [trainerId]);
  await db.query(`DELETE FROM notifications WHERE member_id IN (${mem})`, [like]);
  await db.query(`DELETE FROM payments WHERE member_id IN (${mem})`, [like]);
  await db.query(`DELETE FROM bookings WHERE member_id IN (${mem}) OR session_id IN (SELECT session_id FROM sessions WHERE trainer_id = $2)`, [like, trainerId]);
  await db.query(`DELETE FROM sessions WHERE trainer_id = $1`, [trainerId]);
  await db.query(`DELETE FROM members WHERE email LIKE $1`, [like]);
  await db.query(`DELETE FROM trainers WHERE trainer_id = $1`, [trainerId]);
  await db.query(`DELETE FROM rooms WHERE room_id = $1`, [roomId]);
  await stop();
});

// ---------- partial payment ----------
test('T58 a half payment adds half of the days and is saved with the real amount', async () => {
  const m = await newMember('a58');
  const plan = (await db.query('SELECT plan_id, price, duration_days FROM membership_plans WHERE plan_id = 2')).rows[0];
  const half = Number(plan.price) / 2;
  const r = await m.c.post('/api/payments', { plan_id: 2, amount: half });
  assert.equal(r.status, 201);
  assert.equal(r.data.days_added, Math.floor(plan.duration_days / 2));
  const row = (await db.query('SELECT amount FROM payments WHERE member_id = $1', [m.id])).rows[0];
  assert.equal(Number(row.amount), half);
  assert.match((await m.c.get('/api/me/notifications')).data.notifications[0].message, /partial: 50%/);
});

test('T59 payment without an amount is the full price (old behaviour stays)', async () => {
  const m = await newMember('a59');
  const r = await m.c.post('/api/payments', { plan_id: 1 });
  assert.equal(r.status, 201);
  assert.equal(r.data.days_added, 30);
  assert.equal(Number(r.data.payment.amount), 25);
});

test('T60 too small, too big and wrong amounts are refused', async () => {
  const m = await newMember('a60');
  for (const bad of [0, -5, 1, 25.99, 'ten', 5.555]) {
    const st = (await m.c.post('/api/payments', { plan_id: 1, amount: bad })).status;
    assert.equal(st, 400, String(bad));
  }
  assert.equal((await m.c.post('/api/payments', { plan_id: 1, amount: 6.25 })).status, 201);     // exactly 25%
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM payments WHERE member_id = $1', [m.id])).rows[0].n, 1);
});

test('T61 two half payments give the same time as one full payment (rounding: at most 1 day less)', async () => {
  const a = await newMember('a61'), b = await newMember('b61');
  await a.c.post('/api/payments', { plan_id: 3 });
  await b.c.post('/api/payments', { plan_id: 3, amount: 120 });
  await b.c.post('/api/payments', { plan_id: 3, amount: 120 });
  const va = (await a.c.get('/api/me')).data.member.valid_until;
  const vb = (await b.c.get('/api/me')).data.member.valid_until;
  const diff = (new Date(va) - new Date(vb)) / 86400000;
  assert.ok(diff >= 0 && diff <= 1, `difference ${diff} days`);
});

test('T62 an unpaid member who pays only a part can book again', async () => {
  const m = await newMember('a62');
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 1 WHERE member_id = $1`, [m.id]);
  const s = (await db.query(`SELECT session_id FROM sessions WHERE start_time > NOW() + INTERVAL '3 hours' AND NOT is_cancelled ORDER BY start_time LIMIT 1`)).rows[0].session_id;
  assert.equal((await m.c.post('/api/bookings', { session_id: s })).status, 402);
  assert.equal((await m.c.post('/api/payments', { plan_id: 1, amount: 12.5 })).status, 201);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'paid');
  assert.equal((await m.c.post('/api/bookings', { session_id: s })).status, 201);
});

// ---------- the whole member flow ----------
test('T63 user flow: sign up, trial, book, cancel, book again, pay, attend, rate, points, profile', async () => {
  const m = await newMember('a63');
  const mgr = client();
  assert.equal((await mgr.post('/api/auth/login', { email: 'admin@gym.local', password: 'Admin12345' })).status, 200);

  // 1. sign up gives a trial and the class list is open
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'trial');
  const { rows: sr } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() + INTERVAL '30 hours', NOW() + INTERVAL '31 hours', 5) RETURNING session_id`, [trainerId, roomId]);
  const sid = sr[0].session_id;
  assert.ok((await m.c.get('/api/sessions')).data.sessions.some((s) => s.session_id === sid));

  // 2. book, cancel, book again
  assert.equal((await m.c.post('/api/bookings', { session_id: sid })).status, 201);
  let mine = (await m.c.get('/api/me/bookings')).data.bookings.find((b) => b.session_id === sid);
  assert.equal((await m.c.del(`/api/bookings/${mine.booking_id}`)).status, 200);
  assert.equal((await m.c.post('/api/bookings', { session_id: sid })).status, 201);
  mine = (await m.c.get('/api/me/bookings')).data.bookings.find((b) => b.session_id === sid && b.status === 'booked');

  // 3. pay a part of the price
  assert.equal((await m.c.post('/api/payments', { plan_id: 1, amount: 10 })).status, 201);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'paid');

  // 4. the class takes place: rating is closed until the manager marks attendance
  await db.query(`UPDATE sessions SET start_time = NOW() - INTERVAL '3 hours', end_time = NOW() - INTERVAL '2 hours' WHERE session_id = $1`, [sid]);
  assert.equal((await m.c.post('/api/reviews', { session_id: sid, rating: 5 })).status, 403);
  assert.equal((await mgr.patch(`/api/admin/bookings/${mine.booking_id}`, { status: 'attended' })).status, 200);

  // 5. now the member can rate, points grow, the profile shows the rating
  assert.equal((await m.c.post('/api/reviews', { session_id: sid, rating: 5, comment: 'Flow test' })).status, 201);
  const stats = (await m.c.get('/api/me/stats')).data.stats;
  assert.equal(stats.attended, 1);
  assert.equal(stats.points, 10);
  const row = (await m.c.get('/api/me/bookings')).data.bookings.find((b) => b.session_id === sid && b.status === 'attended');
  assert.ok(row);
  assert.equal(row.my_rating, 5);
  const t = (await m.c.get('/api/trainers')).data.trainers.find((x) => x.trainer_id === trainerId);
  assert.equal(t.avg_rating, 5);

  // 6. the manager sees the rating in the report
  const rep = (await mgr.get('/api/admin/report')).data;
  assert.ok(rep.ratings.n >= 1);
});

test('T64 user flow: a full class sends the member to the waiting list and the place comes back after a cancel', async () => {
  const a = await newMember('a64'), b = await newMember('b64');
  const { rows } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() + INTERVAL '60 hours', NOW() + INTERVAL '61 hours', 1) RETURNING session_id`, [trainerId, roomId]);
  const sid = rows[0].session_id;
  assert.equal((await a.c.post('/api/bookings', { session_id: sid })).status, 201);
  assert.equal((await b.c.post('/api/bookings', { session_id: sid })).status, 409);
  assert.equal((await b.c.post('/api/waitlist', { session_id: sid })).status, 201);
  const mine = (await a.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === sid);
  await a.c.del(`/api/bookings/${mine.booking_id}`);
  assert.equal((await b.c.get('/api/me/bookings')).data.bookings.find((x) => x.session_id === sid).status, 'booked');
  assert.match((await b.c.get('/api/me/notifications')).data.notifications[0].message, /You got a place/);
});
