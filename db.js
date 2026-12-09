const Database = require('better-sqlite3');
const db = new Database(process.env.DB_PATH || './data.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// MODELS
db.exec(`
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  date TEXT NOT NULL,
  location TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 50,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, email)
);
`);

// Seed sample events on first run
if (db.prepare('SELECT COUNT(*) c FROM events').get().c === 0) {
  const ins = db.prepare('INSERT INTO events (title, description, date, location, capacity) VALUES (?,?,?,?,?)');
  ins.run('Web Dev Workshop', 'Hands-on workshop on building full-stack apps.', '2027-01-15 10:00', 'Seminar Hall A', 40);
  ins.run('AI & ML Seminar', 'Intro to machine learning with live demos.', '2027-01-22 14:00', 'Auditorium', 100);
  ins.run('Hackathon 2027', '24-hour coding competition with prizes.', '2027-02-05 09:00', 'Computer Lab', 60);
}
module.exports = db;
