import pytest

from backend.app import create_app


def test_readyz_reports_ready_with_database(client):
    response = client.get('/readyz')
    assert response.status_code == 200
    assert response.json == {'status': 'ready'}


def test_readyz_reports_not_ready_without_database(app, monkeypatch):
    from psycopg import OperationalError

    def unavailable(*args, **kwargs):
        raise OperationalError('database down')

    monkeypatch.setattr('backend.app.connection', unavailable)
    response = app.test_client().get('/readyz')
    assert response.status_code == 503
    assert response.json == {'status': 'not ready'}


@pytest.mark.parametrize(('value', 'expected'), [('0', False), ('1', True), ('', True)])
def test_session_cookie_secure_setting(monkeypatch, value, expected):
    monkeypatch.setenv('SESSION_COOKIE_SECURE', value)
    app = create_app({'SECRET_KEY': 'x', 'DB_OPTIONS': {'dbname': 'login_monitor_test'}})
    assert app.config['SESSION_COOKIE_SECURE'] is expected
