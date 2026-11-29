// Points, levels, streaks and badges (Week 12). Everything is calculated from the bookings table,
// so there is no extra data to keep in sync. Backend: Aiman (Student 1).
const db = require('../db');

const POINTS_ATTENDED = 10;
const POINTS_NO_SHOW = -5;
const LEVELS = [
  { name: 'Bronze', from: 0 },
  { name: 'Silver', from: 50 },
  { name: 'Gold', from: 150 },
  { name: 'Platinum', from: 300 },
];

function weekStart(d) {            // Monday 00:00 of the week of d, as a number
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x.getTime();
}
const WEEK = 7 * 24 * 3600 * 1000;

function streaks(dates, now = new Date()) {
  const weeks = [...new Set(dates.map(weekStart))].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const w of weeks) { run = prev !== null && Math.round((w - prev) / WEEK) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = w; }
  // current streak counts only if the last active week is this week or the week before
  const thisWeek = weekStart(now);
  let current = 0;
  if (weeks.length && thisWeek - weeks[weeks.length - 1] <= WEEK) {
    current = 1;
    for (let i = weeks.length - 1; i > 0 && Math.round((weeks[i] - weeks[i - 1]) / WEEK) === 1; i--) current++;
  }
  return { current, best };
}

function levelFor(points) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (points >= l.from) idx = i; });
  const next = LEVELS[idx + 1] || null;
  return { level: LEVELS[idx].name, next_level: next ? next.name : null, next_level_points: next ? next.from : null,
           progress_pct: next ? Math.round(100 * (points - LEVELS[idx].from) / (next.from - LEVELS[idx].from)) : 100 };
}

async function statsFor(memberId) {
  const { rows } = await db.query(
    `SELECT b.status, s.start_time FROM bookings b JOIN sessions s ON s.session_id = b.session_id
     WHERE b.member_id = $1 AND b.status IN ('attended', 'no_show') AND NOT s.is_cancelled ORDER BY s.start_time`, [memberId]);
  const attended = rows.filter((r) => r.status === 'attended');
  const noShows = rows.length - attended.length;
  const points = Math.max(0, attended.length * POINTS_ATTENDED + noShows * POINTS_NO_SHOW);
  const st = streaks(attended.map((r) => new Date(r.start_time)));
  const early = attended.filter((r) => new Date(r.start_time).getHours() === 7).length;
  const evening = attended.filter((r) => [18, 20].includes(new Date(r.start_time).getHours())).length;
  const badge = (key, title, text, have, need) => ({ key, title, text, progress: Math.min(have, need), target: need, earned: have >= need });
  return {
    attended: attended.length, no_shows: noShows, points,
    ...levelFor(points),
    streak_weeks: st.current, best_streak_weeks: st.best,
    badges: [
      badge('first_class', 'First class', 'Attend your first class', attended.length, 1),
      badge('regular', 'Regular', 'Attend 5 classes', attended.length, 5),
      badge('champion', 'Champion', 'Attend 10 classes', attended.length, 10),
      badge('early_bird', 'Early bird', 'Attend 3 classes at 07:00', early, 3),
      badge('evening', 'Evening regular', 'Attend 5 evening classes (18:00 or 20:00)', evening, 5),
      badge('streak', 'On a streak', 'Train 3 weeks in a row', st.best, 3),
    ],
    rules: { attended: POINTS_ATTENDED, no_show: POINTS_NO_SHOW },
  };
}

module.exports = { statsFor, levelFor, streaks, LEVELS };
