// Week 13 tests: feedback and rating, subscription status (paid / unpaid), auto-renew, manager view.
// Owner: Naima (Student 1, backend tests and user flow). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, client, db, unique } = require('./helpers');

const PASSWORD = 'Test12345';
const run = unique();
const email = (n) => `w13-${n}-${run}@example.com`;
let trainerId, roomId, slot = 0;

// A finished class (started a few hours ago) with our own trainer and room
async function pastSession() {
  slot += 1;
  const { rows } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() - $3 * INTERVAL '1 hour', NOW() - $3 * INTERVAL '1 hour' + INTERVAL '1 hour', 10) RETURNING session_id`,
    [trainerId, roomId, 5 + slot * 3]);
  return rows[0].session_id;
}
async function newMember(name) {
  const c = client();
  const r = await c.post('/api/auth/register', { full_name: 'W13 ' + name, email: email(name), password: PASSWORD });
  assert.equal(r.status, 201);
  const id = (await db.query('SELECT member_id FROM members WHERE email = $1', [email(name)])).rows[0].member_id;
  return { c, id };
}
const bookingStatus = (memberId, sessionId, status) => db.query(
  `INSERT INTO bookings (member_id, session_id, status) VALUES ($1, $2, $3)`, [memberId, sessionId, status]);
async function staff() {
  const c = client();
  assert.equal((await c.post('/api/auth/login', { email: 'admin@gym.local', password: 'Admin12345' })).status, 200);
  return c;
}

test.before(async () => {
  await start();
  trainerId = (await db.query(`INSERT INTO trainers (full_name, speciality) VALUES ('W13 Trainer', 'Test') RETURNING trainer_id`)).rows[0].trainer_id;
  roomId = (await db.query(`INSERT INTO rooms (name, capacity) VALUES ($1, 50) RETURNING room_id`, ['W13 Room ' + run])).rows[0].room_id;
});

test.after(async () => {
  const like = `w13-%-${run}@example.com`;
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

// ---------- feedback and rating ----------
test('T43 a member who attended a class can rate it, and the review is visible on the trainer', async () => {
  const s = await pastSession(); const m = await newMember('a43');
  await bookingStatus(m.id, s, 'attended');
  const r = await m.c.post('/api/reviews', { session_id: s, rating: 5, comment: 'Great class' });
  assert.equal(r.status, 201);
  const list = (await m.c.get(`/api/reviews/trainer/${trainerId}`)).data;
  assert.equal(list.summary.count, 1);
  assert.equal(list.summary.average, 5);
  assert.equal(list.reviews[0].comment, 'Great class');
  assert.equal(Object.hasOwn(list.reviews[0], 'member_id'), false, 'reviews are anonymous');
});

test('T44 a member who did not attend (booked, no-show, cancelled or never booked) cannot rate', async () => {
  const m = await newMember('a44');
  for (const st of ['booked', 'no_show', 'cancelled']) {
    const s = await pastSession();
    await bookingStatus(m.id, s, st);
    assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: 4 })).status, 403, st);
  }
  const never = await pastSession();
  assert.equal((await m.c.post('/api/reviews', { session_id: never, rating: 4 })).status, 403);
});

test('T45 one class can be rated only once', async () => {
  const s = await pastSession(); const m = await newMember('a45');
  await bookingStatus(m.id, s, 'attended');
  assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: 4 })).status, 201);
  assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: 1 })).status, 409);
});

test('T46 wrong ratings and too long comments are refused', async () => {
  const s = await pastSession(); const m = await newMember('a46');
  await bookingStatus(m.id, s, 'attended');
  for (const bad of [0, 6, -1, 4.5, '5', null, undefined]) {
    assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: bad })).status, 400, String(bad));
  }
  assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: 3, comment: 'x'.repeat(301) })).status, 400);
  assert.equal((await m.c.post('/api/reviews', { rating: 3 })).status, 400);
  assert.equal((await m.c.get('/api/me/bookings')).data.bookings.find((b) => b.session_id === s).my_rating, null);
});

test('T47 a comment with HTML is stored as plain text (no script can run from it)', async () => {
  const s = await pastSession(); const m = await newMember('a47');
  await bookingStatus(m.id, s, 'attended');
  const evil = '<img src=x onerror=alert(1)>';
  assert.equal((await m.c.post('/api/reviews', { session_id: s, rating: 2, comment: evil })).status, 201);
  const got = (await m.c.get(`/api/reviews/trainer/${trainerId}`)).data.reviews.find((r) => r.comment === evil);
  assert.ok(got, 'stored exactly as text; the page shows it with textContent');
});

test('T48 the trainer list has an average rating and a review count', async () => {
  const m1 = await newMember('a48'), m2 = await newMember('b48');
  const s1 = await pastSession(), s2 = await pastSession();
  await bookingStatus(m1.id, s1, 'attended'); await bookingStatus(m2.id, s2, 'attended');
  await m1.c.post('/api/reviews', { session_id: s1, rating: 5 });
  await m2.c.post('/api/reviews', { session_id: s2, rating: 2 });
  const t = (await m1.c.get('/api/trainers')).data.trainers.find((x) => x.trainer_id === trainerId);
  assert.ok(t.review_count >= 2);
  const rows = (await db.query('SELECT ROUND(AVG(rating), 1)::float AS a FROM reviews WHERE trainer_id = $1', [trainerId])).rows[0];
  assert.equal(t.avg_rating, rows.a);
});

test('T49 rating needs a login and an unknown trainer gives 404', async () => {
  const anon = client();
  assert.equal((await anon.post('/api/reviews', { session_id: 1, rating: 5 })).status, 401);
  assert.equal((await anon.get(`/api/reviews/trainer/${trainerId}`)).status, 401);
  const m = await newMember('a49');
  assert.equal((await m.c.get('/api/reviews/trainer/99999999')).status, 404);
  assert.equal((await m.c.get('/api/reviews/trainer/abc')).status, 400);
});

test('T50 my bookings show my rating after I rated', async () => {
  const s = await pastSession(); const m = await newMember('a50');
  await bookingStatus(m.id, s, 'attended');
  await m.c.post('/api/reviews', { session_id: s, rating: 4 });
  assert.equal((await m.c.get('/api/me/bookings')).data.bookings.find((b) => b.session_id === s).my_rating, 4);
});

// ---------- subscription: paid / trial / unpaid ----------
test('T51 subscription status: new member is on trial, paying makes it paid, an ended membership is unpaid', async () => {
  const m = await newMember('a51');
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'trial');
  assert.equal((await m.c.post('/api/payments', { plan_id: 1 })).status, 201);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'paid');
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 1 WHERE member_id = $1`, [m.id]);
  const me = (await m.c.get('/api/me')).data.member;
  assert.equal(me.subscription_status, 'unpaid');
  assert.equal(me.membership_paid, false);
});

test('T52 unpaid members cannot book until they pay', async () => {
  const m = await newMember('a52');
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 1 WHERE member_id = $1`, [m.id]);
  const s = (await db.query(`SELECT session_id FROM sessions WHERE start_time > NOW() + INTERVAL '3 hours' AND NOT is_cancelled ORDER BY start_time LIMIT 1`)).rows[0].session_id;
  assert.equal((await m.c.post('/api/bookings', { session_id: s })).status, 402);
  assert.equal((await m.c.post('/api/payments', { plan_id: 1 })).status, 201);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'paid');
});

test('T53 auto-renew: needs true or false, and renews an ended subscription with a demo payment', async () => {
  const m = await newMember('a53');
  assert.equal((await m.c.patch('/api/payments/subscription', { auto_renew: 'yes' })).status, 400);
  assert.equal((await m.c.patch('/api/payments/subscription', {})).status, 400);
  assert.equal((await m.c.patch('/api/payments/subscription', { auto_renew: true })).data.auto_renew, true);
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 2 WHERE member_id = $1`, [m.id]);
  const me = (await m.c.get('/api/me')).data.member;           // opening the profile renews it
  assert.equal(me.subscription_status, 'paid');
  assert.equal(me.auto_renew, true);
  const pays = (await db.query('SELECT COUNT(*)::int AS n FROM payments WHERE member_id = $1', [m.id])).rows[0].n;
  assert.equal(pays, 1);
  const note = (await m.c.get('/api/me/notifications')).data.notifications[0];
  assert.match(note.message, /renewed automatically/);
});

test('T54 with auto-renew off an ended subscription stays unpaid and nothing is charged', async () => {
  const m = await newMember('a54');
  await m.c.patch('/api/payments/subscription', { auto_renew: true });
  await m.c.patch('/api/payments/subscription', { auto_renew: false });
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 2 WHERE member_id = $1`, [m.id]);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'unpaid');
  assert.equal((await db.query('SELECT COUNT(*)::int AS n FROM payments WHERE member_id = $1', [m.id])).rows[0].n, 0);
});

test('T55 turning auto-renew off keeps the time that is already paid', async () => {
  const m = await newMember('a55');
  await m.c.post('/api/payments', { plan_id: 2 });
  const before = (await m.c.get('/api/me')).data.member.valid_until;
  const r = await m.c.patch('/api/payments/subscription', { auto_renew: false });
  assert.equal(r.data.valid_until, before);
  assert.equal((await m.c.get('/api/me')).data.member.subscription_status, 'paid');
});

// ---------- manager view ----------
test('T56 the manager sees paid and unpaid members; a member is refused', async () => {
  const m = await newMember('a56');
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 5 WHERE member_id = $1`, [m.id]);
  const a = await staff();
  const unpaid = (await a.get('/api/admin/members?status=unpaid')).data.members;
  assert.ok(unpaid.some((x) => x.email === email('a56')));
  assert.ok(unpaid.every((x) => x.subscription_status === 'unpaid'));
  assert.equal((await a.get('/api/admin/members?status=hacker')).status, 400);
  assert.equal((await m.c.get('/api/admin/members')).status, 403);
  assert.equal((await m.c.get('/api/admin/reviews')).status, 403);
});

test('T57 the report counts subscriptions and shows trainer ratings', async () => {
  const m = await newMember('a57'), s = await pastSession();
  await bookingStatus(m.id, s, 'attended');
  await m.c.post('/api/reviews', { session_id: s, rating: 1, comment: 'Too loud' });
  const a = await staff();
  const r = (await a.get('/api/admin/report')).data;
  const total = (await db.query(`SELECT COUNT(*)::int AS n FROM members WHERE role = 'member'`)).rows[0].n;
  assert.equal(r.subscriptions.paid + r.subscriptions.trial + r.subscriptions.unpaid + r.subscriptions.inactive, total);
  assert.ok(r.ratings.n >= 1);
  r.by_trainer.forEach((t) => assert.ok('avg_rating' in t && 'reviews' in t));
  const low = (await a.get('/api/admin/reviews?low=1')).data.reviews;
  assert.ok(low.some((x) => x.comment === 'Too loud' && x.rating === 1));
});
