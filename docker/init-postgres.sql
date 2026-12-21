\getenv app_user DB_USER
\getenv app_password DB_PASSWORD
\getenv app_database DB_NAME

CREATE ROLE :"app_user" WITH LOGIN PASSWORD :'app_password';

CREATE DATABASE :"app_database" OWNER :"app_user";
