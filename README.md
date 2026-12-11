# Login Monitor

CET322 course project (Track D, Cybersecurity). Login Monitor records every sign-in
attempt to our own application and flags the fifth failure on the same account within
10 minutes. Synthetic accounts only.

**Status:** project structure and dependencies only. Application code has not started;
`frontend/src` still contains the default Vite starter page.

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
