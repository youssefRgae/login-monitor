import os
from pathlib import Path

import psycopg
import pytest
from argon2 import PasswordHasher
from dotenv import dotenv_values
from psycopg.rows import dict_row

from backend.app import create_app

ROOT = Path(__file__).resolve().parents[2]
TEST_DATABASE = 'login_monitor_test'
STUDENT_PASSWORD = '123456'
ADMIN_PASSWORD = 'test-admin-password'


@pytest.fixture(scope='session')
def database_options():
    dotenv = dotenv_values(ROOT / '.env')
    options = {
        name: os.getenv(f'TEST_DB_{name.upper()}', os.getenv(f'DB_{name.upper()}', dotenv.get(f'DB_{name.upper()}')))
        for name in ('host', 'port', 'user', 'password')
    }
    options = {key: value for key, value in options.items() if value is not None}
    with psycopg.connect(**options, dbname='postgres', autocommit=True) as maintenance:
        exists = maintenance.execute('SELECT 1 FROM pg_database WHERE datname = %s', (TEST_DATABASE,)).fetchone()
        if exists is None:
            maintenance.execute('CREATE DATABASE login_monitor_test')

    options['dbname'] = TEST_DATABASE
    schema = (ROOT / 'backend' / 'db' / 'schema.sql').read_text(encoding='utf-8')
    with psycopg.connect(**options) as conn:
        assert conn.execute('SELECT current_database()').fetchone()[0] == TEST_DATABASE
        conn.execute(schema)
    return options


@pytest.fixture(scope='session')
def hashes():
    hasher = PasswordHasher()
    return hasher.hash(STUDENT_PASSWORD), hasher.hash(ADMIN_PASSWORD)


@pytest.fixture
def db(database_options, hashes):
    student_hash, admin_hash = hashes
    with psycopg.connect(**database_options, autocommit=True, row_factory=dict_row) as conn:
        assert conn.execute('SELECT current_database() AS name').fetchone()['name'] == TEST_DATABASE
        with conn.transaction():
            conn.execute('TRUNCATE sign_in_blocks, login_events, accounts, courses RESTART IDENTITY CASCADE')
            conn.execute('UPDATE detection_rule SET failure_threshold = 5, window_minutes = 10')
            with conn.cursor() as cursor:
                cursor.executemany(
                    '''INSERT INTO accounts (username, full_name, role, password_hash, is_active)
                       VALUES (%s, %s, %s, %s, %s)''',
                    [
                        ('student01', 'Test Student One', 'student', student_hash, True),
                        ('student02', 'Test Student Two', 'student', student_hash, True),
                        ('inactive', 'Inactive Student', 'student', student_hash, False),
                        ('test.admin', 'Test Administrator', 'admin', admin_hash, True),
                    ],
                )
        yield conn


@pytest.fixture
def app(db, database_options):
    app = create_app({
        'TESTING': True, 'SECRET_KEY': 'test-session-signing-key', 'DB_OPTIONS': database_options,
        'SESSION_COOKIE_SECURE': False, 'TRUST_PROXY': False, 'SIGN_IN_LIMIT': 20,
    })
    yield app
    app.extensions['database_pool'].close()


@pytest.fixture
def client(app):
    return app.test_client()
