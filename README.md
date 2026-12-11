# Login Monitor

CET322 course project (Track D, Cybersecurity). Login Monitor records every sign-in
attempt to our own application and flags the fifth failure on the same account within
10 minutes. Synthetic accounts only.

Flask and PostgreSQL handle sign-in sessions, the activity log, detection and
blocks in API mode. The frontend can also run on browser-local synthetic data.

## Structure

```text
login-monitor/
├── frontend/                  React + Vite
│   ├── public/                Static files
│   ├── src/                   React source
│   ├── package.json           Dependencies and scripts
│   └── package-lock.json      Exact versions
├── backend/                   Python + Flask
│   ├── requirements.in        Direct dependencies (edit this one)
│   ├── requirements.txt       Pinned versions (generated)
│   ├── requirements-prod.in   Adds Gunicorn for Linux
│   └── requirements-prod.txt  Pinned versions for Linux (generated)
├── .env.example               Settings template
└── README.md
```

## Prerequisites

- Git
- Node.js 22.12 or newer
- Python 3.14
- PostgreSQL 17 or 18 for API mode

## Setup on Windows (PowerShell)

Clone the private repository (you need to be added as a collaborator):

```powershell
git clone https://github.com/youssefRgae/login-monitor.git
cd login-monitor
```

Install the frontend and backend dependencies from the project root:

```powershell
npm.cmd --prefix frontend ci
py -3.14 -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
```

### Run Flask and Vite together

Copy `.env.example` to `.env` if you need a local configuration. Set a random
`SECRET_KEY` and the `DB_*` values for your PostgreSQL database. Keep the
existing `.env` and seeded database if they are already configured.

For a new local database, create the database and role first, then run
`backend/.venv/Scripts/python.exe backend/scripts/init_db.py` from the project
root to create the tables and seed the administrator and synthetic students.

In one PowerShell terminal at the project root, start Flask:

```powershell
backend/.venv/Scripts/flask.exe --app backend.wsgi --debug run --no-debugger --no-reload --host 127.0.0.1 --port 5000
```

In another terminal, set `VITE_EVENTS_SOURCE=api` in `frontend/.env.local` and run:

```powershell
npm.cmd --prefix frontend run dev
```

Open the address Vite prints, usually `http://localhost:5173`. The Vite proxy
forwards same-origin `/api` requests to Flask. `GET /api/health` returns
`{"status":"ok","database":"ok"}` when Flask can reach PostgreSQL.

Use the seeded administrator at `/admin` and `student01` or `student02` with
password `123456` at the SIS and LMS sign-in pages. The dashboard requires an
administrator session in API mode.

### Try the demo

Remove the `VITE_EVENTS_SOURCE=api` line from `frontend/.env.local` and restart
Vite to run the browser-only demo.

| Page | Address |
| --- | --- |
| University portal | `/` |
| Student Information System | `/sis/sign-in`, then `/sis/account` |
| Learning Management System | `/lms/sign-in`, then `/lms/account` |
| Login Monitor (administrator) | `/admin`, then `/dashboard` |

Sign in to the SIS or LMS as `student01` to `student28` with the password
`Campus@2026`. All accounts and records are synthetic. Every attempt, successful or
not, appears in the Activity Feed straight away, also in another open tab. Five
wrong passwords on one account within ten minutes flag the fifth attempt. Blocks
added under **Settings → Sign-in blocks** apply to both systems.

The demo keeps these attempts in browser storage. To start over, clear the site
data for localhost in the browser.

In **Settings**, the detection rule defaults to five failures in ten minutes. The
demo saves the rule in browser storage and re-evaluates its synthetic event log
when the rule changes. The administrator display profile is under **Settings →
Administrator profile** and also uses browser storage.

## Checks

From the project root:

```powershell
backend/.venv/Scripts/python.exe -m pytest backend/tests -q
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
```

The fixture uses the separate database `login_monitor_test`. Set
`TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER` and `TEST_DB_PASSWORD` for an
isolated PostgreSQL instance or test role. The role must own the test database
or have permission to create it and initialize its schema. The fixture resets
the test tables for each case.

See the [backend handoff](HANDOFF.md) for the API contract, cookie behavior,
rate limiting and proxy configuration.

## Linux deployment (later)

Gunicorn does not run on Windows, so it is only in the production requirements:

```bash
python3 -m pip install -r backend/requirements-prod.txt
```

The WSGI entry point is `backend.wsgi:app`. Nginx serves the built frontend and
proxies `/api` and `/readyz` to Gunicorn on the same origin.

- `GET /readyz` returns `200 {"status": "ready"}` once the database answers, and
  `503` otherwise. Use it for health checks, the Kubernetes readiness probe and
  the startup-time measurement.
- The session cookie is `Secure` by default outside debug mode, so it is only sent
  over HTTPS. The Stage 1 VM is reached on plain `http://localhost:8080`, so set
  `SESSION_COOKIE_SECURE=0` in that VM's `.env`. Leave it unset wherever HTTPS is used.

Docker, Kubernetes and hybrid deployment are scheduled for later stages.

## Changing dependencies

- **Frontend:** `npm.cmd install <package>` in `frontend/`, then commit both `package.json` and `package-lock.json`.
- **Backend:** edit `requirements.in`, then regenerate from `backend/` with [uv](https://docs.astral.sh/uv/) and commit the results:

```powershell
uv pip compile --universal --python-version 3.14 requirements.in -o requirements.txt
uv pip compile --universal --python-version 3.14 -c requirements.txt requirements-prod.in -o requirements-prod.txt
```
