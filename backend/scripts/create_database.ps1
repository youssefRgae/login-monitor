# Creates the login_monitor role and database on the local PostgreSQL server.
# Reads DB_* values from the project's .env and asks for the postgres superuser password.
# Run from the project root:  powershell -ExecutionPolicy Bypass -File backend\scripts\create_database.ps1
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$envFile = Join-Path $root '.env'
if (-not (Test-Path $envFile)) { throw "Missing $envFile. Copy .env.example to .env first." }

$settings = @{}
Get-Content $envFile | Where-Object { $_ -match '^\s*([A-Z_]+)\s*=\s*(.*)$' } | ForEach-Object {
    $settings[$Matches[1]] = $Matches[2].Trim()
}

$psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
    Sort-Object { [int]$_.Directory.Parent.Name } -Descending | Select-Object -First 1
if (-not $psql) { throw 'psql.exe was not found under C:\Program Files\PostgreSQL.' }

Write-Host "Creating role '$($settings.DB_USER)' and database '$($settings.DB_NAME)' on $($settings.DB_HOST):$($settings.DB_PORT)"
Write-Host 'Enter the password of the PostgreSQL "postgres" user when asked.'
& $psql.FullName -h $settings.DB_HOST -p $settings.DB_PORT -U postgres -d postgres -v ON_ERROR_STOP=1 `
    -v "app_user=$($settings.DB_USER)" -v "app_password=$($settings.DB_PASSWORD)" -v "db_name=$($settings.DB_NAME)" `
    -f (Join-Path $root 'backend\db\create_database.sql')
if ($LASTEXITCODE -ne 0) { throw 'psql failed.' }
Write-Host 'Done. Next: backend\.venv\Scripts\python.exe backend\scripts\init_db.py'
