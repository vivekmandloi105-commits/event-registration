require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');

// Optional: admin authentication for event organizers
function admin(req, res, next) {
  if (req.get('x-admin-password') !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

const eventWithCount = `
  SELECT e.*, (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered
  FROM events e`;

// ---------- PUBLIC API ----------
// View event list
app.get('/api/events', (req, res) => {
  res.json(db.prepare(eventWithCount + ' ORDER BY e.date').all());
});

// Event details
app.get('/api/events/:id', (req, res) => {
  const ev = db.prepare(eventWithCount + ' WHERE e.id = ?').get(req.params.id);
  if (!ev) return res.status(404).json({ error: 'Event not found' });
  res.json(ev);
});

// Submit registration form
app.post('/api/events/:id/register', (req, res) => {
  const { name, email, phone } = req.body;
  if (!name || !isEmail(email)) return res.status(400).json({ error: 'Valid name and email are required' });
  const ev = db.prepare(eventWithCount + ' WHERE e.id = ?').get(req.params.id);
  if (!ev) return res.status(404).json({ error: 'Event not found' });
  if (ev.registered >= ev.capacity) return res.status(409).json({ error: 'Event is full' });
  try {
    const info = db.prepare('INSERT INTO registrations (event_id, name, email, phone) VALUES (?,?,?,?)')
      .run(ev.id, name.trim(), email.trim().toLowerCase(), (phone || '').trim());
    res.status(201).json({ id: info.lastInsertRowid, message: 'Registered successfully' });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'You are already registered for this event' });
    throw e;
  }
});

// View a user's registrations (linked by email)
app.get('/api/registrations', (req, res) => {
  const email = (req.query.email || '').trim().toLowerCase();
  if (!isEmail(email)) return res.status(400).json({ error: 'Valid email required' });
  res.json(db.prepare(`
    SELECT r.id, r.name, r.email, r.created_at, e.id AS event_id, e.title, e.date, e.location
    FROM registrations r JOIN events e ON e.id = r.event_id
    WHERE r.email = ? ORDER BY e.date`).all(email));
});

// Cancel registration (must provide the same email)
app.delete('/api/registrations/:id', (req, res) => {
  const email = (req.query.email || '').trim().toLowerCase();
  const info = db.prepare('DELETE FROM registrations WHERE id = ? AND email = ?').run(req.params.id, email);
  if (!info.changes) return res.status(404).json({ error: 'Registration not found for this email' });
  res.json({ message: 'Registration cancelled' });
});

// ---------- ADMIN API ----------
app.post('/api/admin/login', admin, (req, res) => res.json({ ok: true }));

app.post('/api/admin/events', admin, (req, res) => {
  const { title, description, date, location, capacity } = req.body;
  if (!title || !date || !location) return res.status(400).json({ error: 'title, date, location required' });
  const info = db.prepare('INSERT INTO events (title, description, date, location, capacity) VALUES (?,?,?,?,?)')
    .run(title, description || '', date, location, Number(capacity) || 50);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.put('/api/admin/events/:id', admin, (req, res) => {
  const { title, description, date, location, capacity } = req.body;
  const info = db.prepare('UPDATE events SET title=?, description=?, date=?, location=?, capacity=? WHERE id=?')
    .run(title, description || '', date, location, Number(capacity) || 50, req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Event not found' });
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/events/:id', admin, (req, res) => {
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.get('/api/admin/events/:id/registrations', admin, (req, res) => {
  res.json(db.prepare('SELECT id, name, email, phone, created_at FROM registrations WHERE event_id = ? ORDER BY created_at').all(req.params.id));
});

// error handler
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Event Registration running on http://localhost:${PORT}`));
