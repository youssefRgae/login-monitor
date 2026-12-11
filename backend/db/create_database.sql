-- Run once as the PostgreSQL superuser (see backend/scripts/create_database.ps1).
-- Creates the application role and its database. psql variables: app_user, app_password, db_name.
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'app_user', :'app_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'app_user') \gexec

SELECT format('ALTER ROLE %I PASSWORD %L', :'app_user', :'app_password') \gexec

SELECT format('CREATE DATABASE %I OWNER %I ENCODING ''UTF8'' TEMPLATE template0', :'db_name', :'app_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name') \gexec

SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'db_name') \gexec

-- Separate database for pytest (backend/tests/conftest.py). Tests never touch the main database.
SELECT format('CREATE DATABASE %I OWNER %I ENCODING ''UTF8'' TEMPLATE template0', :'db_name' || '_test', :'app_user')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name' || '_test') \gexec

SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'db_name' || '_test') \gexec
