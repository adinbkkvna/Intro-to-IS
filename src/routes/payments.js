// Membership payments (DEMO). Backend: Aiman (Student 1).
// No real money and no card data: the site only records a demo payment and extends the membership.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { notify } = require('../services/waitlist');

const router = express.Router();
router.use(requireAuth);

// POST /api/payments  { plan_id }  pay for a plan: membership is extended by the plan length
router.post('/', async (req, res) => {
  const planId = req.body && req.body.plan_id;
  if (!Number.isInteger(planId)) return res.status(400).json({ error: 'Choose a membership plan' });
  const plan = await db.query('SELECT plan_id, name, price, duration_days FROM membership_plans WHERE plan_id = $1', [planId]);
  if (plan.rows.length === 0) return res.status(400).json({ error: 'Choose a membership plan' });
  const p = plan.rows[0];

  // Only the plan id is read from the request. Card numbers are never accepted or stored.
  const pay = await db.query(
    `INSERT INTO payments (member_id, amount, method, plan_id) VALUES ($1, $2, 'demo_card', $3)
     RETURNING payment_id, amount, paid_at`, [req.user.member_id, p.price, p.plan_id]);
  const m = await db.query(
    `UPDATE members SET plan_id = $2, valid_until = GREATEST(valid_until, CURRENT_DATE) + $3::int
     WHERE member_id = $1 RETURNING to_char(valid_until, 'YYYY-MM-DD') AS valid_until`, [req.user.member_id, p.plan_id, p.duration_days]);
  await notify(req.user.member_id, 'payment', `Payment received: ${p.name} plan, $${Number(p.price).toFixed(0)} (demo).`);
  res.status(201).json({ payment: pay.rows[0], valid_until: m.rows[0].valid_until });
});

// GET /api/payments  my payment history
router.get('/', async (req, res) => {
  const { rows } = await db.query(
    `SELECT pay.payment_id, pay.amount, pay.paid_at, pay.method, pay.status, p.name AS plan_name
     FROM payments pay LEFT JOIN membership_plans p ON p.plan_id = pay.plan_id
     WHERE pay.member_id = $1 ORDER BY pay.paid_at DESC, pay.payment_id DESC LIMIT 20`, [req.user.member_id]);
  res.json({ payments: rows });
});

module.exports = router;
