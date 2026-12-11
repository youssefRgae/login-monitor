# Prompt for Codex: build the Flask backend

Paste everything below the line into Codex.

---

You are building the Flask backend for **Login Monitor**, a CET322 cybersecurity project
in `C:\Users\ym669\Documents\Projects\login-monitor`. Work on branch `main`, step by step,
and stop after each step to run its checks. Do not move to the next step until the current
one passes. Do not commit or push unless I ask.

## What exists already (read these first)

- `README.md` and `HANDOFF.md`: the API contract the React frontend already expects.
  Follow it exactly: paths, status codes, JSON field names (camelCase where shown).
- `frontend/src/api/*.js`: the frontend adapters. With `VITE_EVENTS_SOURCE=api` they call
  `/api/...`. Read `campus.js`, `events.js`, `signIn.js`, `signInBlocks.js`, `detectionRule.js`.
- `frontend/src/data/campusDirectory.js`: the shape of the student record the SIS and
  LMS account pages render (`findStudent()`).
- `backend/db/schema.sql`: the PostgreSQL schema. **The database is already created and
  seeded** (`backend/scripts/init_db.py`). Do not drop or recreate it. If you need a schema
  change, add an idempotent statement to `schema.sql` and re-run `init_db.py`.
- `.env` (project root, gitignored): `SECRET_KEY`, `DB_HOST`, `DB_PORT`, `DB_NAME`,
  `DB_USER`, `DB_PASSWORD`. Never print, log or commit it.
- Python 3.14 venv in `backend/.venv` with Flask 3.1, psycopg 3, argon2-cffi,
  python-dotenv (see `backend/requirements.in`). If you add a dependency, add it to
  `requirements.in` and recompile with
  `uv pip compile --universal --python-version 3.14 backend/requirements.in -o backend/requirements.txt`.
- Seeded accounts: one admin, and students `student01`, `student02` (password `123456`).
  Passwords are argon2id hashes in `accounts.password_hash`.
- PostgreSQL runs locally on Windows (port 5432). **Do not use Docker** at this stage.

## Rules that apply to every step

- Never store, log or return a submitted password. Verify with `argon2.PasswordHasher`.
  Call `check_needs_rehash` after a successful verify and update the hash if needed.
- Use parameterized SQL only (psycopg placeholders). No string-built SQL.
- Unknown username and wrong password return the same `401` body and take similar time
  (verify against a dummy hash when the account does not exist).
- Every SIS, LMS and admin sign-in attempt writes one row to `login_events` before the
  response is sent. Admin attempts use `system = 'ADMIN'`.
- Server-side sessions are the source of truth: Flask's signed cookie session with
  `HttpOnly`, `SameSite=Lax`, `Secure` when not in debug, and a fixed lifetime (8 hours).
  Store the account id, role and the system the session belongs to. Call
  `session.clear()` then set values on sign-in (prevents session fixation).
- State-changing admin requests (POST, PATCH, DELETE) need a CSRF check: require the
  `X-Requested-With: fetch` header or a double-submit token, and update the frontend
  adapter to send it if needed.
- Client IP: `request.remote_addr`, with `ProxyFix(x_for=1)` only when
  `TRUST_PROXY=1` (for Nginx later). Normalize with `ipaddress`.
- Keep functions small, add docstrings where the reason is not obvious, and write tests
  with pytest against a separate test database (`login_monitor_test`, created by a
  fixture using the same schema). Never run tests against the main database.

## Steps

### Step 1: Application skeleton
`backend/app/__init__.py` with `create_app()`, config loaded from `.env`, a psycopg
connection pool (`psycopg_pool`), `backend/wsgi.py` exposing `app` for Gunicorn, JSON error
handlers (400, 401, 403, 404, 405, 500 without stack traces), and `GET /api/health` that
returns `{"status": "ok", "database": "ok"}` after a `SELECT 1`.
Check: `flask --app backend.wsgi run` and `curl http://127.0.0.1:5000/api/health`.

### Step 2: Accounts and password verification
`app/auth.py`: look up accounts case-insensitively by trimmed username, verify the
argon2 hash, dummy-hash for unknown users, refuse inactive accounts
(`failure_reason = 'inactive'`, same generic 401).
Check: pytest for correct password, wrong password, unknown user, inactive user.

### Step 3: Recording attempts and the detection rule
`app/events.py`: `record_attempt(system, username, account_id, ip, user_agent, success, failure_reason)`
inserts into `login_events` and, for a failure, counts failures on the same lower(username)
within `detection_rule.window_minutes`. When the count reaches `failure_threshold`, set
`flagged = true` and store the rule snapshot on that row. Do it in one transaction.
Check: 5 wrong passwords in a row flag only the 5th; failures older than the window do not count;
changing the rule changes the outcome.

### Step 4: Sign-in blocks
`app/blocks.py` following `HANDOFF.md` ("Enforce the blocks"): canonical targets
(lower-case username; normalized IP, IPv4-mapped IPv6 to IPv4), checked before password
verification. A blocked attempt is recorded with `failure_reason = 'blocked'` and returns `403`.
Check: account block works from any IP; IP block works for any account; removing one block
leaves the other in effect.

### Step 5: SIS and LMS endpoints
`POST /api/{system}/sign-in`, `GET /api/{system}/me`, `POST /api/{system}/sign-out`
for `sis` and `lms`, as in `HANDOFF.md`. Only `student` accounts can sign in here.
A session for SIS is not valid for LMS and the other way round (store the system in the session).
`/me` builds the record from `accounts`, `students`, `enrollments`, `courses`, `tuition`
in the shape of `findStudent()`, plus `currentSignIn` and `previousSignIn` from `login_events`.
Check: sign in as `student01` on SIS, `/api/sis/me` returns the record, `/api/lms/me` returns 401.

### Step 6: Admin authentication
`POST /api/auth/sign-in` (admin accounts only, `system = 'ADMIN'`), `GET /api/auth/me`,
`POST /api/auth/sign-out`. A decorator `@admin_required` returns 401 when signed out and
403 for non-admins. Connect the frontend dashboard guard and Sign out button to these endpoints
when `VITE_EVENTS_SOURCE=api`. Remove the "Skip to dashboard" bypass in API mode only.

### Step 7: Dashboard APIs (all `@admin_required`)
- `GET /api/events` (newest first, `?limit=` default 500, max 2000) in the shape documented in
  `frontend/src/api/events.js`: `result` is `"success"` or `"failure"`, plus `system`,
  `failure_reason`, `flagged`, and `detection_rule` for flagged rows. Only SIS and LMS rows.
- `GET /api/accounts` as documented in the same file.
- `GET` and `PATCH /api/settings/detection-rule` (`{ failureThreshold, windowMinutes }`, validated).
- `GET`, `POST`, `DELETE /api/settings/sign-in-blocks` as in `HANDOFF.md`.

### Step 8: Connect the frontend
Add a Vite dev proxy in `frontend/vite.config.js` so `/api` goes to `http://127.0.0.1:5000`.
Create `frontend/.env.local` with `VITE_EVENTS_SOURCE=api` (gitignored). Run both servers and
test in a browser: SIS and LMS sign-in with `student01`, five wrong passwords flag the account in
the Activity Feed, a block stops sign-in, the admin sign-in protects `/dashboard`.
`npm run lint` and `npm run build` must pass.

### Step 9: Rate limiting and hardening
Add a simple per-IP limit on the sign-in endpoints (for example 20 attempts per minute, with
`429`), security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`),
and make sure no endpoint leaks whether a username exists.

### Step 10: Documentation
Update `README.md` with how to run the backend and frontend together, and `HANDOFF.md` with
what is now implemented. Prepare for the later stages (VM with Nginx + Gunicorn, then Docker,
Kubernetes, Hybrid) by keeping all configuration in environment variables, but do not build
those stages now.

At the end, report: what each step added, the test results, and anything you could not finish.
