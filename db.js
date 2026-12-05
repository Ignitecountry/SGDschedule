// db.js
import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 10000,
});

async function rawQuery(text, params) {
  const client = await pool.connect();
  try {
    return await client.query(text, params);
  } finally {
    client.release();
  }
}

// Compatibility shim: keeps your existing .prepare().get()/.all()/.run() code working
export const db = {
  prepare: (sql) => {
    let i = 1;
    const pgSql = sql.replace(/\?/g, () => `$${i++}`);
    return {
      get: async (...args) => {
        const r = await rawQuery(pgSql, args);
        return r.rows[0];
      },
      all: async (...args) => {
        const r = await rawQuery(pgSql, args);
        return r.rows;
      },
      run: async (...args) => {
        // For INSERT ... RETURNING id you'd append RETURNING id; here we
        // detect plain INSERTs and append RETURNING id automatically
        let finalSql = pgSql;
        if (/^\s*insert/i.test(sql) && !/returning/i.test(sql)) {
          finalSql = pgSql + " RETURNING id";
        }
        const r = await rawQuery(finalSql, args);
        return {
          changes: r.rowCount,
          lastInsertRowid: r.rows[0]?.id,
        };
      },
    };
  },
};

// One-time schema init — call on server start
export async function initSchema() {
  await rawQuery(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('manager','chef','server')),
      active INTEGER DEFAULT 1,
      email_notifications INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS shifts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      role TEXT NOT NULL,
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      created_by INTEGER REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS time_off_requests (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','denied')),
      reviewed_by INTEGER REFERENCES users(id),
      reviewed_at TEXT,
      created_at TEXT DEFAULT (now()::text)
    );
    CREATE TABLE IF NOT EXISTS swap_requests (
      id SERIAL PRIMARY KEY,
      requester_id INTEGER NOT NULL REFERENCES users(id),
      target_shift_id INTEGER NOT NULL REFERENCES shifts(id),
      claimed_by_id INTEGER REFERENCES users(id),
      status TEXT DEFAULT 'open' CHECK(status IN ('open','pending_manager','approved','denied','cancelled')),
      reviewed_by INTEGER REFERENCES users(id),
      reviewed_at TEXT,
      created_at TEXT DEFAULT (now()::text)
    );
  `);
}

export default pool;