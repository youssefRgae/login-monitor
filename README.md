# Login Monitor

CET322 course project (Track D, Cybersecurity). Login Monitor records every sign-in
attempt to our own application and flags the fifth failure on the same account within
10 minutes. Synthetic accounts only.

The frontend runs on synthetic sign-in activity. The Flask backend is pending.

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
- PostgreSQL 18 (needed once the backend code starts)

## Setup on Windows (PowerShell)

Clone the private repository (you need to be added as a collaborator):

```powershell
git clone https://github.com/youssefRgae/login-monitor.git
cd login-monitor
```

Frontend:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open the address Vite prints, usually http://localhost:5173. Stop it with Ctrl+C.

### Try the demo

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
added under **Settings → Sign-in blocks** apply to both systems. Open **Demo
accounts** under a sign-in form to change the demo source IP address.

The demo keeps these attempts in browser storage. To start over, clear the site
data for localhost in the browser.

In **Settings**, the detection rule defaults to five failures in ten minutes. The
demo saves the rule in browser storage and re-evaluates its synthetic event log
when the rule changes. The administrator display profile is under **Settings →
Administrator profile** and also uses browser storage.

When Flask is ready, set `VITE_EVENTS_SOURCE=api` in `frontend/.env.local` and
serve `/api` on the frontend origin. The detection settings adapter uses
`GET /api/settings/detection-rule` to load the rule and `PATCH` on the same path
to replace its two values. Both success responses and the PATCH request use
`{ "failureThreshold": 5, "windowMinutes": 10 }`. The API owns live flagging.
Flagged events can include a `detection_rule` object of the same shape so the
dashboard can review historical flags against the rule that triggered them.

See [Backend handoff](HANDOFF.md) for the sign-in block endpoints and server-side
enforcement.

Backend, from the project root:

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Settings, from the project root:

```powershell
Copy-Item .env.example .env
```

Then edit `.env`. Git ignores it, so your values stay on your machine.

## Linux deployment (later)

Gunicorn does not run on Windows, so it is only in the production requirements:

```bash
python3 -m pip install -r backend/requirements-prod.txt
```

Run it inside a virtual environment. VirtualBox, Docker, Kubernetes and Hybrid come in
later stages.

## Changing dependencies

- **Frontend:** `npm.cmd install <package>` in `frontend/`, then commit both `package.json` and `package-lock.json`.
- **Backend:** edit `requirements.in`, then regenerate from `backend/` with [uv](https://docs.astral.sh/uv/) and commit the results:

```powershell
uv pip compile --universal --python-version 3.14 requirements.in -o requirements.txt
uv pip compile --universal --python-version 3.14 -c requirements.txt requirements-prod.in -o requirements-prod.txt
```
