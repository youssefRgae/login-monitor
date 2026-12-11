from backend.app import create_app
from conftest import STUDENT_PASSWORD
from test_admin import CSRF


def test_shared_rate_limit_and_audit(app, client, db):
    app.config['SIGN_IN_LIMIT'] = 2
    credentials = {'username': 'student01', 'password': STUDENT_PASSWORD}
    assert client.post('/api/sis/sign-in', json=credentials).status_code == 200
    assert client.post('/api/lms/sign-in', json={'username': 'unknown', 'password': 'wrong'}).status_code == 401
    response = client.post(
        '/api/auth/sign-in', json=credentials, headers={**CSRF, 'X-Forwarded-For': '192.0.2.25'},
    )
    assert response.status_code == 429
    assert response.headers['Retry-After'] == '60'
    last = db.execute('SELECT system, failure_reason, source_ip FROM login_events ORDER BY id DESC LIMIT 1').fetchone()
    assert last['system'] == 'ADMIN' and last['failure_reason'] == 'blocked'
    assert str(last['source_ip']) == '127.0.0.1'
    assert client.post('/api/sis/sign-in', json=credentials, environ_overrides={'REMOTE_ADDR': '192.0.2.25'}).status_code == 200
    db.execute("UPDATE login_events SET occurred_at = occurred_at - interval '2 minutes'")
    assert client.post('/api/sis/sign-in', json=credentials).status_code == 200


def test_trusted_proxy_and_security_headers(db, database_options):
    app = create_app({
        'TESTING': True, 'SECRET_KEY': 'proxy-test-key', 'DB_OPTIONS': database_options,
        'TRUST_PROXY': True, 'SIGN_IN_LIMIT': 20,
    })
    try:
        response = app.test_client().post(
            '/api/sis/sign-in', json={'username': 'student01', 'password': STUDENT_PASSWORD},
            headers={'X-Forwarded-For': '192.0.2.1, ::ffff:192.0.2.2'},
        )
        assert response.status_code == 200
        assert 'Secure' in response.headers['Set-Cookie']
        assert response.headers['X-Frame-Options'] == 'DENY'
        assert response.headers['X-Content-Type-Options'] == 'nosniff'
        assert response.headers['Referrer-Policy'] == 'no-referrer'
        assert response.headers['Cache-Control'] == 'no-store'
        assert str(db.execute('SELECT source_ip FROM login_events').fetchone()['source_ip']) == '192.0.2.2'
    finally:
        app.extensions['database_pool'].close()


def test_internal_errors_return_generic_json(app, client):
    app.config['PROPAGATE_EXCEPTIONS'] = False

    @app.get('/api/test-crash')
    def crash():
        raise RuntimeError('Private internal detail')

    response = client.get('/api/test-crash')
    assert response.status_code == 500
    assert response.json == {'error': 'Internal Server Error'}
