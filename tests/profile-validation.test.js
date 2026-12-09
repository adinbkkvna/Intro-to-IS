// Bug fix: PATCH /api/me with a plan_id that is not a whole number must answer 400, not 500. Owner: Aiman.
const test = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, client, db, unique } = require('./helpers');

const PASSWORD = 'Test12345';
const email = `plan-${unique()}@example.com`;
let c;

test.before(async () => {
  await start();
  c = client();
  assert.equal((await c.post('/api/auth/register', { full_name: 'Plan Test', email, password: PASSWORD })).status, 201);
});

test.after(async () => {
  await db.query('DELETE FROM members WHERE email = $1', [email]);
  await stop();
});

test('T75 a wrong plan_id in the profile gives 400 (not 500) and a right one still works', async () => {
  for (const bad of ['abc', 2.5, {}, [], null, true]) {
    const r = await c.patch('/api/me', { plan_id: bad });
    assert.equal(r.status, 400, `plan_id ${JSON.stringify(bad)} should give 400, got ${r.status}`);
  }
  assert.equal((await c.patch('/api/me', { plan_id: 999999 })).status, 400);   // a whole number, but no such plan
  const first = (await db.query('SELECT plan_id FROM membership_plans ORDER BY plan_id LIMIT 1')).rows[0].plan_id;
  const ok = await c.patch('/api/me', { plan_id: first });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.member.plan_id, first);
});
