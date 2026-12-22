# Login Monitor

CET322 | Track D - Cybersecurity

Students use synthetic accounts to sign in to SIS and LMS. Administrators review attempts, investigate flags and manage blocks. The default rule flags the fifth failed sign-in on an account within ten minutes. The overview covers 24 hours. Use the Activity Feed to find older events.

## Choose a deployment

| Model | Application | Database | Lab URL |
| --- | --- | --- | --- |
| [1. Virtual machines](#1-virtual-machines) | Nginx and Gunicorn on cloud-server-01 | PostgreSQL 18 on cloud-server-02 | http://192.168.186.10 |
| [2. Docker Compose](#2-docker-compose) | One application container | PostgreSQL container with a named volume | http://192.168.186.10:8080 |
| [3. Kubernetes](#3-kubernetes) | Two application Pods | PostgreSQL Pod with a 1 GiB claim | http://localhost:8083 |
| [4. Hybrid](#4-hybrid) | Two application Pods | Stage 1 database VM | http://localhost:8084 |

Stages 1 and 4 share records. Stages 2 and 3 have independent databases. The two localhost URLs require [port forwarding](#access-and-verification). Use a separate browser profile for each localhost deployment if switching between sessions.

React and Vite live in `frontend/`. Flask, the SQL schema, database setup and tests live in `backend/`. See [HANDOFF.md](HANDOFF.md) for the API contract. [Windows development](#setup-on-windows-powershell) includes a browser-only demo.

## Before deploying

Clone the repository on each application host with an authorized GitHub account. Run commands from the repository root unless stated otherwise. Stop on errors.

```bash
git clone https://github.com/youssefRgae/login-monitor.git
cd login-monitor
```

Use an isolated lab network and synthetic data. Replace the lab IPs consistently if yours differ. Keep credentials outside Git. Use HTTP cookie settings only on the private lab network. Enable secure cookies and HTTPS for public access. Run database initialization only on a fresh database. Repeating it can reset account data.

## 1. Virtual machines

Use two Ubuntu VMs with a private interface and a separate internet connection. The lab used Ubuntu 26.04, Python 3.14, Node.js 22.12+ and PostgreSQL 18. Assign 192.168.186.10 to cloud-server-01 and 192.168.186.20 to cloud-server-02. Follow the static IP steps below so the addresses survive a reboot.

### Static private IPs that survive a reboot

Run these steps on both VMs. The lab VMs use NetworkManager, with ens33 for NAT and ens37 for the private network. On Ubuntu 26.04 the early boot image can request a DHCP address for ens37 before NetworkManager applies the static one, so the VM comes back with the wrong private IP.

1. Find the profile name of ens37, then make it static. Use 192.168.186.20/24 on cloud-server-02.

```bash
nmcli connection show
PROFILE="Wired connection 1"
sudo nmcli connection modify "$PROFILE" connection.interface-name ens37 \
  ipv4.method manual ipv4.addresses 192.168.186.10/24 ipv4.may-fail no \
  connection.autoconnect yes connection.autoconnect-priority 100
```

2. Stop systemd-networkd from managing ens37.

```bash
sudo tee /etc/systemd/network/05-ens37-unmanaged.network >/dev/null <<'CONF'
[Match]
Name=ens37

[Link]
Unmanaged=yes
CONF
sudo networkctl reload
sudo nmcli connection up "$PROFILE"
```

3. Remove early networking from the boot image. Do this only on a VM that boots from a local disk. Take a VM snapshot first, check that the host has free disk space, and keep a copy of the current image.

```bash
KERNEL="$(uname -r)"
sudo cp -a "/boot/initrd.img-$KERNEL" "/root/initrd.img-$KERNEL.backup"
echo 'omit_dracutmodules+=" dyn-netconf systemd-networkd "' | \
  sudo tee /etc/dracut.conf.d/10-no-early-network.conf
sudo dracut --force "/boot/initrd.img-$KERNEL" "$KERNEL"
sudo lsinitrd -m "/boot/initrd.img-$KERNEL" | grep -E 'dyn-netconf|systemd-networkd|lvm'
```

The last command must not list dyn-netconf or systemd-networkd. If the root disk uses LVM, it must still list lvm. Do not reboot until both are true.

4. After PostgreSQL is installed on cloud-server-02, make it wait for the network. Otherwise it can start before 192.168.186.20 exists and listen only on 127.0.0.1.

```bash
sudo systemctl enable NetworkManager-wait-online.service
sudo install -d /etc/systemd/system/postgresql@18-main.service.d
sudo tee /etc/systemd/system/postgresql@18-main.service.d/network-online.conf >/dev/null <<'CONF'
[Unit]
Wants=network-online.target
After=network-online.target
CONF
sudo systemctl daemon-reload
```

5. Reboot one VM at a time and check the result.

```bash
ip -br addr show ens37
nmcli -f NAME,DEVICE connection show --active
sudo ss -lntp | grep 5432        # cloud-server-02 only
curl -fsS http://192.168.186.10/readyz   # after both VMs are installed
```

### Database VM

Install PostgreSQL 18. For a fresh cluster run the following, choosing a unique role password at the prompt.

```bash
sudo apt update
sudo apt install postgresql-18
sudo -u postgres createuser --login --pwprompt login_monitor_app
sudo -u postgres createdb --owner=login_monitor_app login_monitor
```

In `/etc/postgresql/18/main/postgresql.conf` set `listen_addresses = 'localhost,192.168.186.20'` and enable SSL with a valid server certificate and key. In the same directory, add the following rule to `pg_hba.conf` before any conflicting rules. Keep local administration rules intact.

```text
host login_monitor login_monitor_app 192.168.186.10/32 scram-sha-256
```

With UFW active and private interface ens37, allow just the compute VM. Preserve SSH access. Verify the private listener after restart.

```bash
sudo ufw allow in on ens37 from 192.168.186.10 to 192.168.186.20 port 5432 proto tcp
sudo pg_ctlcluster 18 main restart
sudo ss -lntp | grep 5432
```

### Application VM

Install Node.js 22.12+ with npm, Git and Python 3.14. From the checkout, prepare the production build.

```bash
sudo apt update
sudo apt install nginx python3-venv postgresql-client curl
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements-prod.txt
npm --prefix frontend ci
VITE_EVENTS_SOURCE=api npm --prefix frontend run build
sudo install -d /var/www/login-monitor
sudo cp -R frontend/dist/. /var/www/login-monitor/
test -e .env || (umask 077 && cp .env.example .env)
chmod 600 .env
```

Edit the local `.env`. Set DB_HOST=192.168.186.20, DB_PORT=5432, DB_NAME=login_monitor, DB_USER=login_monitor_app and DB_PASSWORD to the role password. Generate a private SECRET_KEY with `python3 -c 'import secrets; print(secrets.token_hex(32))'`. Set TRUST_PROXY=1 behind the loopback proxy below and SESSION_COOKIE_SECURE=0 for lab HTTP. On first setup run `backend/.venv/bin/python backend/scripts/init_db.py` and enter synthetic administrator credentials.

Create `/etc/systemd/system/login-monitor.service`. Replace labuser and the paths with the checkout owner and absolute paths.

```ini
[Unit]
Description=Login Monitor
After=network-online.target
Wants=network-online.target

[Service]
User=labuser
WorkingDirectory=/home/labuser/login-monitor
EnvironmentFile=/home/labuser/login-monitor/.env
ExecStart=/home/labuser/login-monitor/backend/.venv/bin/gunicorn --workers 2 --bind 127.0.0.1:8000 backend.wsgi:app
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Create `/etc/nginx/conf.d/login-monitor.conf` with the following server block. Restrict TCP 80 to the lab clients in the VM firewall.

```nginx
server {
    listen 80;
    server_name 192.168.186.10;
    root /var/www/login-monitor;
    location / { try_files $uri $uri/ /index.html; }
    location ~ ^/(api/|readyz$) {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now login-monitor nginx
sudo nginx -t && sudo systemctl reload nginx
curl -fsS http://192.168.186.10/readyz
curl -fsS http://192.168.186.10/api/health
```

## 2. Docker Compose


Run from the repository root on a lab VM with Docker Engine, Compose v2, Buildx, Python 3 and curl. Check that the six Docker deployment files are present in your checkout. The lab uses 192.168.186.10 on the private interface. If your VM has another private address, update the host binding in compose.yaml and the URL below. Keep this HTTP demo on an isolated network.

### Fresh installation only

Use a fresh Compose project with an empty database volume. Preserve the existing environment files for any existing deployment. The following commands generate local credentials and refuse to overwrite existing files.

~~~bash
(
set -euC
umask 077
test ! -e .env.docker && test ! -e .env.postgres || exit 1
cat > .env.docker <<ENV
SECRET_KEY=$(python3 -c 'import secrets; print(secrets.token_hex(32))')
DB_HOST=db
DB_PORT=5432
DB_NAME=login_monitor
DB_USER=login_monitor_app
DB_PASSWORD=$(python3 -c 'import secrets; print(secrets.token_hex(24))')
TRUST_PROXY=1
SESSION_COOKIE_SECURE=0
DB_POOL_MAX=8
SIGN_IN_LIMIT=20
ACADEMIC_CURRENT_TERM="Fall 2026"
ACADEMIC_PREVIOUS_TERM="Spring 2026"
ENV
echo "POSTGRES_PASSWORD=$(python3 -c 'import secrets; print(secrets.token_hex(24))')" > .env.postgres
)
~~~

Continue only after success. Keep both files out of Git. Run each command in order and stop on errors.

~~~bash
sudo docker compose --env-file .env.docker config --quiet
sudo docker compose --env-file .env.docker build app
sudo docker compose --env-file .env.docker up -d --wait --wait-timeout 120 db
sudo docker compose --env-file .env.docker run --rm app python backend/scripts/init_db.py
~~~

Enter a demo administrator email and unique password at the prompts. PostgreSQL runs docker/init-postgres.sql on initial volume creation. The Python script sets up the tables and accounts. Repeating it can reset passwords and student enrollments.

### Start and verify an initialized deployment

~~~bash
sudo docker compose --env-file .env.docker up -d --wait --wait-timeout 120
sudo docker compose --env-file .env.docker ps
curl -fsS --max-time 10 http://192.168.186.10:8080/readyz
curl -fsS --max-time 10 http://192.168.186.10:8080/api/health
~~~

Expect two healthy services, ready and database OK. Open http://192.168.186.10:8080 in the host browser. To pause both services, run `sudo docker compose --env-file .env.docker stop`. Keep the named volume and credentials for subsequent starts. Removing the volume deletes its stored data.

## 3. Kubernetes

Use Docker Desktop with Linux containers, Minikube and kubectl on Windows. Both Kubernetes deployments use the local image with `imagePullPolicy: Never`. Build from the checkout or load the Stage 2 image archive instead. Use the same architecture as the node.

```powershell
minikube start --driver=docker
kubectl --context minikube get nodes
kubectl --context minikube get storageclass
docker build -t login-monitor:v1 .
minikube image load login-monitor:v1
minikube image ls | Select-String 'login-monitor'
```

For the archive route replace the build and load commands with `minikube image load "$HOME\login-monitor-v1.tar"`. The default storage class must support dynamic provisioning. The node also needs access to postgres:18 or a preloaded copy.

```powershell
$k = @('--context','minikube','-n','login-monitor')
kubectl --context minikube apply -f k8s/00-namespace.yaml
kubectl @k apply -f k8s/01-configmap.yaml
kubectl @k get secret login-monitor-secrets --ignore-not-found -o name
```

### First installation only

If an existing database volume is present, reuse its original Secret. For an empty installation create the Secret once in PowerShell.

```powershell
& {
    function New-LoginMonitorValue {
        $bytes = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) }
        finally { $rng.Dispose() }
        return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    }

    $secret = @{
        apiVersion = 'v1'
        kind = 'Secret'
        metadata = @{ name = 'login-monitor-secrets'; namespace = 'login-monitor' }
        type = 'Opaque'
        stringData = @{
            SECRET_KEY = (New-LoginMonitorValue)
            DB_PASSWORD = (New-LoginMonitorValue)
            POSTGRES_PASSWORD = (New-LoginMonitorValue)
        }
    }
    $secret | ConvertTo-Json -Depth 5 -Compress | kubectl --context minikube -n login-monitor create -f -
}

```

### Start PostgreSQL

```powershell
kubectl @k apply -f k8s/02-postgres-pvc.yaml
kubectl @k apply -f k8s/03-postgres.yaml
kubectl @k rollout status deployment/postgres --timeout=180s
kubectl @k get pvc
```

Wait for postgres-data to be Bound and PostgreSQL to be ready. On a **fresh database only**, create this temporary Pod. It uses the application role and receives no PostgreSQL administrator password.

```powershell
@'
apiVersion: v1
kind: Pod
metadata:
  name: db-init
  namespace: login-monitor
spec:
  restartPolicy: Never
  automountServiceAccountToken: false
  containers:
    - name: init
      image: login-monitor:v1
      imagePullPolicy: Never
      command: ["python", "-c", "import time; time.sleep(1800)"]
      envFrom:
        - configMapRef:
            name: login-monitor-config
      env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: login-monitor-secrets
              key: DB_PASSWORD
        - name: SECRET_KEY
          valueFrom:
            secretKeyRef:
              name: login-monitor-secrets
              key: SECRET_KEY
'@ | kubectl @k create -f -
kubectl @k wait --for=condition=Ready pod/db-init --timeout=90s
kubectl @k exec -it db-init -- python backend/scripts/init_db.py
```

After successful initialization remove only the temporary Pod with `kubectl @k delete pod db-init`. Keep the PVC.

### Start the application

```powershell
kubectl @k apply -f k8s/04-app.yaml
kubectl @k rollout status deployment/login-monitor --timeout=120s
kubectl @k get pods,svc,pvc
```

## 4. Hybrid

Use the initialized Stage 1 database VM and the Minikube image from Stage 3. No in-cluster database is needed in this namespace. Keep the VM online. Check DB_HOST in `hybrid/01-configmap.yaml`.

The VM observed the Windows VMnet1 address 192.168.186.1 for connections from Minikube. Confirm your actual source before granting access. On the database VM allow only that address on the private interface. Add this additional rule to pg_hba.conf for TLS connections.

```text
hostssl login_monitor login_monitor_app 192.168.186.1/32 scram-sha-256
```

```bash
sudo ufw allow in on ens37 from 192.168.186.1 to 192.168.186.20 port 5432 proto tcp
sudo pg_ctlcluster 18 main reload
```

PGSSLMODE=require requests encrypted transport. PGSSLCERTMODE=disable prevents the client from trying to read a client certificate under /root. The lab uses password authentication. For server identity verification configure a trusted CA and verify-full with a matching hostname.

In Windows PowerShell, use the existing VM application role password when prompted. The block preserves an existing Secret.

```powershell
$h = @('--context','minikube','-n','login-monitor-hybrid')
kubectl --context minikube apply -f hybrid/00-namespace.yaml
kubectl @h apply -f hybrid/01-configmap.yaml
& {
    $ns = 'login-monitor-hybrid'
    $name = 'login-monitor-secrets'
    $existing = kubectl --context minikube -n $ns get secret $name --ignore-not-found -o name
    if ($LASTEXITCODE -ne 0) { throw 'Cannot check the namespace.' }
    if (!$existing) {
        $pw = Read-Host 'Stage 1 password for login_monitor_app' -AsSecureString
        if (!$pw.Length) { throw 'Empty password. Nothing created.' }
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $bytes = New-Object byte[] 32
            $rng.GetBytes($bytes)
            $key = [BitConverter]::ToString($bytes).Replace('-', '')
            $db = [Net.NetworkCredential]::new('', $pw).Password
            $obj = @{
                apiVersion = 'v1'
                kind = 'Secret'
                metadata = @{ name = $name; namespace = $ns }
                type = 'Opaque'
                data = @{
                    DB_PASSWORD = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($db))
                    SECRET_KEY = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($key))
                }
            }
            $obj | ConvertTo-Json -Depth 5 -Compress | kubectl --context minikube -n $ns create -f -
            if ($LASTEXITCODE -ne 0) { throw 'Secret creation failed.' }
        } finally {
            $rng.Dispose()
            $pw.Dispose()
            $db = $key = $obj = $bytes = $null
        }
    }
    kubectl --context minikube -n $ns describe secret $name
}

kubectl @h apply -f hybrid/04-app.yaml
kubectl @h rollout status deployment/login-monitor --timeout=120s
kubectl @h get pods,svc,endpointslices
```

After changing environment values in the ConfigMap, restart the application with `kubectl @h rollout restart deployment/login-monitor` and wait for rollout again. Do not initialize the VM database again.

## Access and verification

Run each port-forward in its own PowerShell window and keep it open.

```powershell
kubectl --context minikube -n login-monitor port-forward service/login-monitor 8083:80
```

```powershell
kubectl --context minikube -n login-monitor-hybrid port-forward service/login-monitor 8084:80
```

From another PowerShell window, set the URL to the deployment under test.

```powershell
$base = 'http://localhost:8084'
curl.exe -fsS --max-time 10 "$base/readyz"
curl.exe -fsS --max-time 10 "$base/api/health"
```

Expect HTTP 200 with status ready and then database and status both ok. Sign in with a synthetic student and check the event in the administrator Activity Feed. For hybrid persistence, compare its ID with the VM database before and after Pod replacement. Port forwarding selects a single Pod and may need restarting after replacement. Check continuity through the Service from an independent in-cluster client.

### Scale the hybrid application

```powershell
$h = @('--context','minikube','-n','login-monitor-hybrid')
kubectl @h scale deployment/login-monitor --replicas=4
kubectl @h rollout status deployment/login-monitor --timeout=120s
kubectl @h get pods,endpointslices
```

After the test restore two replicas with `kubectl @h scale deployment/login-monitor --replicas=2`. If a Pod stays unready, check `kubectl @h logs deployment/login-monitor --tail=30` and verify the database listener, source address, credentials and TLS settings. Never paste secrets into logs or issues.

## Local development prerequisites

- Git
- Node.js 22.12 or newer
- Python 3.14
- PostgreSQL 17 or 18 for API mode

## Setup on Windows (PowerShell)

For a new checkout with collaborator access use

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
added under **Settings > Sign-in blocks** apply to both systems.

The demo keeps these attempts in browser storage. To start over, clear the site
data for localhost in the browser.

In **Settings**, the detection rule defaults to five failures in ten minutes. The
demo saves the rule in browser storage and re-evaluates its synthetic event log
when the rule changes. The administrator display profile is under **Settings >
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

## Changing dependencies

- **Frontend:** `npm.cmd install <package>` in `frontend/`, then commit both `package.json` and `package-lock.json`.
- **Backend:** edit `requirements.in`, then regenerate from `backend/` with [uv](https://docs.astral.sh/uv/) and commit the results:

```powershell
uv pip compile --universal --python-version 3.14 requirements.in -o requirements.txt
uv pip compile --universal --python-version 3.14 -c requirements.txt requirements-prod.in -o requirements-prod.txt
```
