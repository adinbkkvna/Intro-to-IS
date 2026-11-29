// PostgreSQL connection pool. Always use parameters ($1, $2) in queries: never build SQL from user text.
const { Pool } = require('pg');
const config = require('./config');

// Hosted databases (Render, Neon, ...) need SSL; a database on your own computer does not.
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(config.databaseUrl);
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: local ? false : { rejectUnauthorized: false },
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
