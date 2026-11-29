// Feedback and rating (Week 13). Backend: Aiman (Student 1), table: Tomiris (Student 2).
// Rule: only a member who ATTENDED the class (booking status "attended") can rate it, once.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// POST /api/reviews  { session_id, rating 1-5, comment? }
router.post('/', async (req, res) => {
  const { session_id, rating, comment } = req.body || {};
  if (!Number.isInteger(session_id)) return res.status(400).json({ error: 'Choose a class to rate' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be from 1 to 5 stars' });
  let text = null;
  if (comment !== undefined && comment !== null) {
    if (typeof comment !== 'string') return res.status(400).json({ error: 'Comment must be text' });
    text = comment.trim() || null;
    if (text && text.length > 300) return res.status(400).json({ error: 'Comment is too long (300 characters at most)' });
  }

  // Did this member really attend? The manager marks attendance after the class.
  const att = await db.query(
    `SELECT s.trainer_id FROM bookings b JOIN sessions s ON s.session_id = b.session_id
     WHERE b.member_id = $1 AND b.session_id = $2 AND b.status = 'attended'`, [req.user.member_id, session_id]);
  if (att.rows.length === 0) return res.status(403).json({ error: 'You can rate only classes you attended' });

  try {
    const { rows } = await db.query(
      `INSERT INTO reviews (member_id, session_id, trainer_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5) RETURNING review_id, rating, comment, created_at`,
      [req.user.member_id, session_id, att.rows[0].trainer_id, rating, text]);
    res.status(201).json({ review: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'You already rated this class' });
    throw err;
  }
});

// GET /api/reviews/trainer/:id  rating summary and latest reviews of a trainer (names are not shown)
router.get('/trainer/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Bad trainer id' });
  const t = await db.query('SELECT trainer_id, full_name FROM trainers WHERE trainer_id = $1', [id]);
  if (t.rows.length === 0) return res.status(404).json({ error: 'Trainer not found' });
  const sum = await db.query(
    `SELECT COUNT(*)::int AS count, ROUND(AVG(rating), 1)::float AS average,
            COUNT(*) FILTER (WHERE rating = 5)::int AS r5, COUNT(*) FILTER (WHERE rating = 4)::int AS r4,
            COUNT(*) FILTER (WHERE rating = 3)::int AS r3, COUNT(*) FILTER (WHERE rating = 2)::int AS r2,
            COUNT(*) FILTER (WHERE rating = 1)::int AS r1
     FROM reviews WHERE trainer_id = $1`, [id]);
  const list = await db.query(
    `SELECT r.rating, r.comment, r.created_at, c.name AS class_name
     FROM reviews r JOIN sessions s ON s.session_id = r.session_id JOIN classes c ON c.class_id = s.class_id
     WHERE r.trainer_id = $1 ORDER BY r.created_at DESC, r.review_id DESC LIMIT 10`, [id]);
  res.json({ trainer: t.rows[0], summary: sum.rows[0], reviews: list.rows });
});

module.exports = router;
