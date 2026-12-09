// Week 15: manager can edit and delete classes (PATCH and DELETE /api/admin/sessions/:id). Tests: Naima (Student 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, client, db, unique, DEMO_ADMIN_PASSWORD } = require('./helpers');

const PASSWORD = 'Test12345';
const run = unique();
let trainerId, trainer2Id, roomId, room2Id, slot = 0;

// a future class far away from the seed data, so there is no clash
async function mkSession(capacity = 5) {
  slot += 1;
  const hours = 24 * 500 + slot * 4;
  const { rows } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() + $3 * INTERVAL '1 hour', NOW() + $3 * INTERVAL '1 hour' + INTERVAL '1 hour', $4) RETURNING session_id`,
    [trainerId, roomId, hours, capacity]);
  return rows[0].session_id;
}
async function boss() {
  const c = client();
  assert.equal((await c.post('/api/auth/login', { email: 'admin@gym.local', password: DEMO_ADMIN_PASSWORD })).status, 200);
  return c;
}
async function member(n) {
  const c = client();
  const email = `w15-${n}-${run}@example.com`;
  assert.equal((await c.post('/api/auth/register', { full_name: 'W15 ' + n, email, password: PASSWORD })).status, 201);
  return c;
}

test.before(async () => {
  await start();
  trainerId = (await db.query(`INSERT INTO trainers (full_name, speciality) VALUES ('W15 Trainer', 'Test') RETURNING trainer_id`)).rows[0].trainer_id;
  trainer2Id = (await db.query(`INSERT INTO trainers (full_name, speciality) VALUES ('W15 Trainer 2', 'Test') RETURNING trainer_id`)).rows[0].trainer_id;
  roomId = (await db.query(`INSERT INTO rooms (name, capacity) VALUES ($1, 50) RETURNING room_id`, ['W15 Room ' + run])).rows[0].room_id;
  room2Id = (await db.query(`INSERT INTO rooms (name, capacity) VALUES ($1, 50) RETURNING room_id`, ['W15 Room 2 ' + run])).rows[0].room_id;
});

test.after(async () => {
  const mem = `SELECT member_id FROM members WHERE email LIKE $1`;
  const like = `w15-%-${run}@example.com`;
  const ours = `SELECT session_id FROM sessions WHERE trainer_id IN ($2, $3)`;
  await db.query(`DELETE FROM notifications WHERE member_id IN (${mem})`, [like]);
  await db.query(`DELETE FROM waitlist WHERE member_id IN (${mem})`, [like]);
  await db.query(`DELETE FROM bookings WHERE member_id IN (${mem}) OR session_id IN (${ours})`, [like, trainerId, trainer2Id]);
  await db.query(`DELETE FROM sessions WHERE trainer_id IN ($1, $2)`, [trainerId, trainer2Id]);
  await db.query(`DELETE FROM members WHERE email LIKE $1`, [like]);
  await db.query(`DELETE FROM trainers WHERE trainer_id IN ($1, $2)`, [trainerId, trainer2Id]);
  await db.query(`DELETE FROM rooms WHERE room_id IN ($1, $2)`, [roomId, room2Id]);
  await stop();
});

test('T65 a member cannot edit or delete a class (403), a visitor gets 401', async () => {
  const id = await mkSession();
  const m = await member('a');
  assert.equal((await m.patch(`/api/admin/sessions/${id}`, { capacity: 9 })).status, 403);
  assert.equal((await m.del(`/api/admin/sessions/${id}`)).status, 403);
  const guest = client();
  assert.equal((await guest.patch(`/api/admin/sessions/${id}`, { capacity: 9 })).status, 401);
  assert.equal((await guest.del(`/api/admin/sessions/${id}`)).status, 401);
  const row = (await db.query('SELECT capacity FROM sessions WHERE session_id = $1', [id])).rows[0];
  assert.equal(row.capacity, 5);
});

test('T66 manager changes trainer, room and places of a class', async () => {
  const id = await mkSession();
  const b = await boss();
  const r = await b.patch(`/api/admin/sessions/${id}`, { trainer_id: trainer2Id, room_id: room2Id, capacity: 12 });
  assert.equal(r.status, 200);
  assert.equal(r.data.session.trainer_id, trainer2Id);
  assert.equal(r.data.session.room_id, room2Id);
  assert.equal(r.data.session.capacity, 12);
});

test('T67 manager moves the start time and the end time moves with it', async () => {
  const id = await mkSession();
  const b = await boss();
  const before = (await db.query('SELECT start_time, end_time FROM sessions WHERE session_id = $1', [id])).rows[0];
  const day = (await db.query(`SELECT to_char(NOW() + INTERVAL '700 days', 'YYYY-MM-DD') AS d`)).rows[0].d;
  const r = await b.patch(`/api/admin/sessions/${id}`, { start_time: `${day}T09:00`, duration_min: 90 });
  assert.equal(r.status, 200);
  const after = (await db.query(`SELECT to_char(start_time, 'YYYY-MM-DD"T"HH24:MI') AS s, EXTRACT(EPOCH FROM (end_time - start_time)) / 60 AS m FROM sessions WHERE session_id = $1`, [id])).rows[0];
  assert.equal(after.s, `${day}T09:00`);
  assert.equal(Number(after.m), 90);
  assert.notEqual(new Date(before.start_time).getTime(), new Date(`${day}T09:00`).getTime());
});

test('T68 wrong input is refused: bad capacity, past time, unknown trainer, empty or wrong type', async () => {
  const id = await mkSession();
  const b = await boss();
  const url = `/api/admin/sessions/${id}`;
  assert.equal((await b.patch(url, { capacity: 0 })).status, 400);
  assert.equal((await b.patch(url, { capacity: 101 })).status, 400);
  assert.equal((await b.patch(url, { capacity: 'ten' })).status, 400);
  assert.equal((await b.patch(url, { duration_min: 10 })).status, 400);
  assert.equal((await b.patch(url, { start_time: '2020-01-01T10:00' })).status, 400);
  assert.equal((await b.patch(url, { start_time: 'tomorrow' })).status, 400);
  assert.equal((await b.patch(url, { trainer_id: 999999 })).status, 400);
  assert.equal((await b.patch('/api/admin/sessions/abc', { capacity: 5 })).status, 400);
  assert.equal((await b.patch('/api/admin/sessions/99999999', { capacity: 5 })).status, 404);
});

test('T69 places cannot go below the number of people already booked', async () => {
  const id = await mkSession(5);
  const b = await boss();
  const m1 = await member('b1'); const m2 = await member('b2');
  assert.equal((await m1.post('/api/bookings', { session_id: id })).status, 201);
  assert.equal((await m2.post('/api/bookings', { session_id: id })).status, 201);
  assert.equal((await b.patch(`/api/admin/sessions/${id}`, { capacity: 1 })).status, 409);
  assert.equal((await b.patch(`/api/admin/sessions/${id}`, { capacity: 2 })).status, 200);
});

test('T70 a clash with another class of the same trainer is refused (409)', async () => {
  const first = await mkSession();
  const second = await mkSession();
  const b = await boss();
  const t = (await db.query('SELECT start_time FROM sessions WHERE session_id = $1', [first])).rows[0].start_time;
  const stamp = (await db.query(`SELECT to_char($1::timestamp, 'YYYY-MM-DD"T"HH24:MI') AS s`, [t])).rows[0].s;
  assert.equal((await b.patch(`/api/admin/sessions/${second}`, { start_time: stamp })).status, 409);
});

test('T71 booked members are told when their class changes', async () => {
  const id = await mkSession();
  const b = await boss();
  const m = await member('c');
  assert.equal((await m.post('/api/bookings', { session_id: id })).status, 201);
  assert.equal((await b.patch(`/api/admin/sessions/${id}`, { room_id: room2Id })).status, 200);
  const notes = (await m.get('/api/me/notifications')).data;
  const list = notes.notifications || notes;
  assert.ok(list.some((n) => /changed/i.test(n.message)));
});

test('T72 a class that has started or was cancelled cannot be edited', async () => {
  const b = await boss();
  const { rows } = await db.query(
    `INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
     VALUES (1, $1, $2, NOW() - INTERVAL '30 minutes', NOW() + INTERVAL '30 minutes', 5) RETURNING session_id`, [trainerId, roomId]);
  assert.equal((await b.patch(`/api/admin/sessions/${rows[0].session_id}`, { capacity: 9 })).status, 409);
  const cancelled = await mkSession();
  assert.equal((await b.post(`/api/admin/sessions/${cancelled}/cancel`, {})).status, 200);
  assert.equal((await b.patch(`/api/admin/sessions/${cancelled}`, { capacity: 9 })).status, 409);
});

test('T73 manager deletes a class nobody booked', async () => {
  const id = await mkSession();
  const b = await boss();
  assert.equal((await b.del(`/api/admin/sessions/${id}`)).status, 200);
  assert.equal((await db.query('SELECT 1 FROM sessions WHERE session_id = $1', [id])).rowCount, 0);
  assert.equal((await b.del(`/api/admin/sessions/${id}`)).status, 404);
});

test('T74 a class with bookings is not deleted, it must be cancelled instead', async () => {
  const id = await mkSession();
  const b = await boss();
  const m = await member('d');
  assert.equal((await m.post('/api/bookings', { session_id: id })).status, 201);
  const r = await b.del(`/api/admin/sessions/${id}`);
  assert.equal(r.status, 409);
  assert.match(r.data.error, /Cancel it/);
  assert.equal((await db.query('SELECT 1 FROM sessions WHERE session_id = $1', [id])).rowCount, 1);
  assert.equal((await b.del('/api/admin/sessions/abc')).status, 400);
});
