const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { notify } = require('../services/waitlist');

const router = express.Router();
router.use(requireAuth);

router.post('/', async (req, res) => {
  const planId = req.body && req.body.plan_id;
  if (!Number.isInteger(planId)) return res.status(400).json({ error: 'Choose a membership plan' });
  const plan = await db.query('SELECT plan_id, name, price, duration_days FROM membership_plans WHERE plan_id = $1', [planId]);
  if (plan.rows.length === 0) return res.status(400).json({ error: 'Choose a membership plan' });
  const p = plan.rows[0];
  const price = Number(p.price);


  let amount = price;
  const given = req.body.amount;
  if (given !== undefined && given !== null) {
    if (typeof given !== 'number' || !Number.isFinite(given) || Math.round(given * 100) !== given * 100) {
      return res.status(400).json({ error: 'Amount must be a number with at most 2 decimals' });
    }
    const min = Math.ceil(price * 25) / 100;                      
    if (given > price) return res.status(400).json({ error: `Amount cannot be more than the plan price ($${price})` });
    if (given < min) return res.status(400).json({ error: `Minimum partial payment is $${min.toFixed(2)} (25% of the plan)` });
    amount = given;
  }
  const days = Math.max(1, Math.floor(p.duration_days * amount / price));

  const pay = await db.query(
    `INSERT INTO payments (member_id, amount, method, plan_id) VALUES ($1, $2, 'demo_card', $3)
     RETURNING payment_id, amount, paid_at`, [req.user.member_id, amount, p.plan_id]);
  const m = await db.query(
    `UPDATE members SET plan_id = $2, valid_until = GREATEST(valid_until, CURRENT_DATE) + $3::int
     WHERE member_id = $1 RETURNING to_char(valid_until, 'YYYY-MM-DD') AS valid_until`, [req.user.member_id, p.plan_id, days]);
  const part = amount < price ? ` (partial: ${Math.round(100 * amount / price)}% of the price, +${days} days)` : '';
  await notify(req.user.member_id, 'payment', `Payment received: ${p.name} plan, $${amount.toFixed(2).replace(/\.00$/, '')}${part} (demo).`);
  res.status(201).json({ payment: pay.rows[0], days_added: days, valid_until: m.rows[0].valid_until });
});

router.get('/', async (req, res) => {
  const { rows } = await db.query(
    `SELECT pay.payment_id, pay.amount, pay.paid_at, pay.method, pay.status, p.name AS plan_name
     FROM payments pay LEFT JOIN membership_plans p ON p.plan_id = pay.plan_id
     WHERE pay.member_id = $1 ORDER BY pay.paid_at DESC, pay.payment_id DESC LIMIT 20`, [req.user.member_id]);
  res.json({ payments: rows });
});


router.patch('/subscription', async (req, res) => {
  const v = req.body && req.body.auto_renew;
  if (typeof v !== 'boolean') return res.status(400).json({ error: 'auto_renew must be true or false' });
  const { rows } = await db.query(
    `UPDATE members SET auto_renew = $2 WHERE member_id = $1
     RETURNING auto_renew, to_char(valid_until, 'YYYY-MM-DD') AS valid_until`, [req.user.member_id, v]);
  res.json(rows[0]);
});

module.exports = router;
