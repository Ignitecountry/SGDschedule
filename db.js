import Database from "better-sqlite3";
const db = new Database("scheduler.db");
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, role TEXT NOT NULL CHECK(role IN ('manager','chef','server')), active INTEGER DEFAULT 1, email_notifications INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS shifts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL, role TEXT NOT NULL, notes TEXT);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT, date TEXT NOT NULL, created_by INTEGER);
CREATE TABLE IF NOT EXISTS time_off_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, reason TEXT, status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','denied')), reviewed_by INTEGER, reviewed_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS swap_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, requester_id INTEGER NOT NULL, target_shift_id INTEGER NOT NULL, claimed_by_id INTEGER, status TEXT DEFAULT 'open' CHECK(status IN ('open','pending_manager','approved','denied','cancelled')), reviewed_by INTEGER, reviewed_at TEXT, created_at TEXT DEFAULT (datetime('now')));
`);

export default db;
