from conftest import ADMIN_PASSWORD, STUDENT_PASSWORD


CSRF = {'X-Requested-With': 'fetch'}


def admin_sign_in(client):
    return client.post('/api/auth/sign-in', json={'username': 'test.admin', 'password': ADMIN_PASSWORD}, headers=CSRF)


def test_admin_role_and_csrf(client, db):
    assert client.get('/api/auth/me').status_code == 401
    assert client.post('/api/sis/sign-in', json={'username': 'student01', 'password': STUDENT_PASSWORD}).status_code == 200
    assert client.get('/api/auth/me').status_code == 403
    assert client.post('/api/auth/sign-in', json={'username': 'student01', 'password': STUDENT_PASSWORD}, headers=CSRF).status_code == 401
    assert client.post('/api/auth/sign-in', json={'username': 'test.admin', 'password': ADMIN_PASSWORD}).status_code == 403
    assert admin_sign_in(client).status_code == 204
    assert client.get('/api/auth/me').json == {'username': 'test.admin', 'name': 'Test Administrator', 'role': 'admin'}
    assert client.get('/api/sis/me').status_code == 401
    assert client.post('/api/auth/sign-out').status_code == 403
    assert client.get('/api/auth/me').status_code == 200
    assert client.post('/api/auth/sign-out', headers=CSRF).status_code == 204
    assert client.get('/api/auth/me').status_code == 401
    assert db.execute("SELECT count(*) AS n FROM login_events WHERE system = 'ADMIN'").fetchone()['n'] == 3


def test_disabled_admin_loses_session_access(client, db):
    assert admin_sign_in(client).status_code == 204
    db.execute("UPDATE accounts SET is_active = false WHERE username = 'test.admin'")
    assert client.get('/api/auth/me').status_code == 403
