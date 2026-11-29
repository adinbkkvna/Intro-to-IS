// Subscription status of a member (Week 13). Backend: Aiman (Student 1).
//   paid     = membership is valid and the member paid at least once
//   trial    = membership is valid, never paid (7-day trial for new members)
//   unpaid   = membership has ended: booking is blocked until the member pays
//   inactive = the account was switched off by the manager
const db = require('../db');

// SQL fragment: use with the members table aliased as m
const STATUS_SQL = `
  CASE WHEN m.status <> 'active' THEN 'inactive'
       WHEN m.valid_until < CURRENT_DATE THEN 'unpaid'
       WHEN EXISTS (SELECT 1 FROM payments pay WHERE pay.member_id = m.member_id AND pay.status = 'paid') THEN 'paid'
       ELSE 'trial' END`;

// If auto-renew is on and the membership has ended, take a demo payment for the current plan.
async function renewIfDue(memberId) {
  const { rows } = await db.query(
    `SELECT m.member_id, m.plan_id, p.price, p.duration_days, p.name
     FROM members m JOIN membership_plans p ON p.plan_id = m.plan_id
     WHERE m.member_id = $1 AND m.auto_renew AND m.status = 'active' AND m.valid_until < CURRENT_DATE`, [memberId]);
  if (rows.length === 0) return false;
  const r = rows[0];
  await db.query(`INSERT INTO payments (member_id, amount, method, plan_id) VALUES ($1, $2, 'demo_card', $3)`, [memberId, r.price, r.plan_id]);
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE + $2::int WHERE member_id = $1`, [memberId, r.duration_days]);
  await db.query(`INSERT INTO notifications (member_id, kind, message) VALUES ($1, 'payment', $2)`,
    [memberId, `Subscription renewed automatically: ${r.name} plan, $${Number(r.price).toFixed(0)} (demo).`]);
  return true;
}

module.exports = { STATUS_SQL, renewIfDue };
