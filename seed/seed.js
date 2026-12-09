// Fills the database with DEMO data: plans, classes, trainers, rooms, sessions (2 weeks back, 2 weeks ahead),
// demo members and past bookings. Run after db:setup:  npm run db:seed
// Demo logins: admin@gym.local and member@gym.local. Their passwords come from .env (DEMO_ADMIN_PASSWORD, DEMO_MEMBER_PASSWORD).
require('dotenv').config();
const db = require('../src/db');
const { hashPassword } = require('../src/security');

(async () => {
  await db.query(`
    INSERT INTO membership_plans (name, price, duration_days) VALUES
      ('Monthly', 25, 30), ('Quarterly', 65, 90), ('Yearly', 240, 365);
    INSERT INTO classes (name, level) VALUES
      ('Yoga', 'beginner'), ('HIIT', 'advanced'), ('Pilates', 'all'), ('Strength', 'all'), ('Cardio', 'all');
    INSERT INTO trainers (full_name, speciality, bio) VALUES
      ('Aigerim T.', 'Yoga, Pilates', 'Demo profile: 6 years of teaching, calm classes for beginners.'),
      ('Marat S.', 'HIIT, Cardio', 'Demo profile: former athlete, high-energy interval training.'),
      ('Dias K.', 'Strength', 'Demo profile: strength coach, technique first, safe weights.');
    INSERT INTO rooms (name, capacity) VALUES ('Studio A', 20), ('Studio B', 15);
  `);

  if (!process.env.DEMO_ADMIN_PASSWORD || !process.env.DEMO_MEMBER_PASSWORD) {
    console.error('Set DEMO_ADMIN_PASSWORD and DEMO_MEMBER_PASSWORD in .env first (see .env.example).');
    process.exit(1);
  }
  const adminHash = await hashPassword(process.env.DEMO_ADMIN_PASSWORD);
  const memberHash = await hashPassword(process.env.DEMO_MEMBER_PASSWORD);
  await db.query(
    `INSERT INTO members (full_name, email, password_hash, role, plan_id) VALUES
       ('Gym Manager', 'admin@gym.local', $1, 'admin', 3),
       ('Demo Member', 'member@gym.local', $2, 'member', 1)`,
    [adminHash, memberHash]
  );
  await db.query(
    `INSERT INTO members (full_name, email, password_hash, plan_id)
     SELECT 'Member ' || g, 'member' || g || '@demo.local', $1, 1 + g % 3
     FROM generate_series(1, 28) g`,
    [memberHash]
  );

  // Membership dates and demo payments (a payment is only a demo record: no card data exists anywhere)
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE + 20 WHERE role = 'member'`);
  await db.query(`
    INSERT INTO payments (member_id, amount, paid_at, method, plan_id)
    SELECT m.member_id, p.price, NOW() - (m.member_id % 25) * INTERVAL '1 day', 'demo_card', p.plan_id
    FROM members m JOIN membership_plans p ON p.plan_id = m.plan_id WHERE m.role = 'member'`);

  // Subscription states for the demo: some members are unpaid (expired) and some are on the 7-day trial
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE - 3 WHERE role = 'member' AND email <> 'member@gym.local' AND member_id % 7 = 0`);
  await db.query(`DELETE FROM payments WHERE member_id IN (SELECT member_id FROM members WHERE role = 'member' AND email <> 'member@gym.local' AND member_id % 7 = 3)`);
  await db.query(`UPDATE members SET valid_until = CURRENT_DATE + 4 WHERE role = 'member' AND email <> 'member@gym.local' AND member_id % 7 = 3`);
  await db.query(`UPDATE members SET auto_renew = TRUE WHERE role = 'member' AND member_id % 4 = 1`);

  // Sessions: 4 slots a day (07:00, 12:00, 18:00, 20:00; survey: 18:00 and 20:00 are the favourite times), Mon-Sat, from 14 days ago to 14 days ahead
  await db.query(`
    INSERT INTO sessions (class_id, trainer_id, room_id, start_time, end_time, capacity)
    SELECT 1 + ((d + h_i) % 5 + 5) % 5, 1 + ((d + h_i) % 3 + 3) % 3, 1 + ((d + h_i) % 2 + 2) % 2,
           CURRENT_DATE + d + h * INTERVAL '1 hour',
           CURRENT_DATE + d + h * INTERVAL '1 hour' + INTERVAL '1 hour',
           CASE WHEN h = 7 THEN 10 ELSE 15 END
    FROM generate_series(-14, 14) d,
         (VALUES (7, 0), (12, 1), (18, 2), (20, 3)) AS t(h, h_i)
    WHERE EXTRACT(DOW FROM CURRENT_DATE + d) <> 0`);

  // Past bookings so the manager report has data (same pattern as the SIS 9 demo: 07:00 weak, 18:00 full)
  await db.query(`
    DO $$
    DECLARE s RECORD; m RECORD; v INT; target INT; n INT;
    BEGIN
      FOR s IN SELECT session_id, capacity, EXTRACT(HOUR FROM start_time) AS hr
               FROM sessions WHERE start_time < NOW() LOOP
        target := CASE WHEN s.hr = 18 THEN s.capacity
                       WHEN s.hr IN (12, 20) THEN (s.capacity * 0.7)::INT
                       ELSE (s.capacity * 0.3)::INT END;
        n := 0;
        FOR m IN SELECT member_id FROM members WHERE status = 'active' AND role = 'member'
                 ORDER BY md5(member_id::text || '-' || s.session_id::text) LOOP
          EXIT WHEN n >= target;
          v := ('x' || substr(md5(m.member_id::text || ':' || s.session_id::text), 1, 6))::bit(24)::int % 100;
          INSERT INTO bookings (member_id, session_id, status)
          VALUES (m.member_id, s.session_id,
                  CASE WHEN v < 10 THEN 'cancelled'
                       WHEN v < 10 + CASE WHEN s.hr = 7 THEN 30 ELSE 8 END THEN 'no_show'
                       ELSE 'attended' END);
          n := n + 1;
        END LOOP;
      END LOOP;
    END $$;`);

  // Demo reviews: about one attended class in four was rated (the demo member keeps unrated classes to try the form)
  await db.query(`
    INSERT INTO reviews (member_id, session_id, trainer_id, rating, comment, created_at)
    SELECT b.member_id, b.session_id, s.trainer_id,
           (ARRAY[3,4,4,5,5,5,2,4])[1 + ('x' || substr(md5(b.booking_id::text), 1, 4))::bit(16)::int % 8],
           (ARRAY['Great energy, will come again', 'Clear explanations', NULL, 'Very good class', NULL, 'A bit crowded, but fun', 'Loved the music', NULL])[1 + ('x' || substr(md5(b.booking_id::text || 'c'), 1, 4))::bit(16)::int % 8],
           s.end_time + INTERVAL '1 hour'
    FROM bookings b JOIN sessions s ON s.session_id = b.session_id JOIN members m ON m.member_id = b.member_id
    WHERE b.status = 'attended' AND m.email <> 'member@gym.local'
      AND ('x' || substr(md5(b.booking_id::text || 'r'), 1, 4))::bit(16)::int % 4 = 0`);

  console.log('Demo data created. Log in with admin@gym.local (password from .env).');
  await db.pool.end();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
