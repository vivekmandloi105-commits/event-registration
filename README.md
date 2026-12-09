# Event Registration System
Express.js + SQLite (better-sqlite3) backend, vanilla HTML/CSS/JS frontend (served from `/public`).

## Features
- Models: `events`, `registrations` (unique per event+email)
- API: list events, event details, register, view my registrations (by email), cancel registration
- Optional: organizer panel (password protected) — add/edit/delete events, view attendees
- Capacity check, duplicate-registration check, validation

## Run locally
```bash
npm install
cp .env.example .env     # set ADMIN_PASSWORD
npm start                # http://localhost:3000
```

## API
| Method | Route | Description |
|---|---|---|
| GET | /api/events | event list |
| GET | /api/events/:id | event details |
| POST | /api/events/:id/register | `{name,email,phone}` |
| GET | /api/registrations?email= | my registrations |
| DELETE | /api/registrations/:id?email= | cancel |
| POST/PUT/DELETE | /api/admin/events | organizer (header `x-admin-password`) |
| GET | /api/admin/events/:id/registrations | attendees |

## Deploy on Render (free)
1. Push to GitHub. 2. Render → New → Web Service → select repo.
3. Build: `npm install` · Start: `npm start`
4. Env vars: `ADMIN_PASSWORD=your-password`
Note: free Render disk is temporary, so the SQLite data resets on redeploy/restart. For permanent data, add a Render Disk and set `DB_PATH=/var/data/data.db`.
