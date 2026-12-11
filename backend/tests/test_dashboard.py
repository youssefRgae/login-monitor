from conftest import STUDENT_PASSWORD
from test_admin import CSRF, admin_sign_in


SETTINGS = '/api/settings'


def test_dashboard_requires_admin(client):
    paths = ['/api/events', '/api/accounts', f'{SETTINGS}/detection-rule', f'{SETTINGS}/sign-in-blocks']
    assert all(client.get(path).status_code == 401 for path in paths)
    assert client.post('/api/sis/sign-in', json={'username': 'student01', 'password': STUDENT_PASSWORD}).status_code == 200
    assert all(client.get(path).status_code == 403 for path in paths)
    assert client.post(f'{SETTINGS}/sign-in-blocks', json={'type': 'account', 'target': 'student01'}, headers=CSRF).status_code == 403


def test_events_and_account_summary(client):
    assert admin_sign_in(client).status_code == 204
    for number in range(5):
        system = 'sis' if number % 2 else 'lms'
        expected = 429 if number == 4 else 401  # the flagged failure starts the lockout
        assert client.post(f'/api/{system}/sign-in', json={'username': 'student01', 'password': 'wrong'}).status_code == expected
    newest = client.get('/api/events?limit=1').json
    assert len(newest) == 1
    assert newest[0]['flagged'] is True
    assert newest[0]['detection_rule'] == {'failureThreshold': 5, 'windowMinutes': 10}
    assert newest[0]['result'] == 'failure' and newest[0]['system'] == 'LMS'
    assert newest[0]['failure_reason'] == 'wrong_password'
    assert newest[0]['occurred_at'].endswith('Z')
    assert len(client.get('/api/events').json) == 5
    assert client.get('/api/events?limit=abc').status_code == 400
    assert client.get('/api/events?limit=0').status_code == 400
    accounts = {row['username']: row for row in client.get('/api/accounts').json}
    assert accounts['student01'] == {'username': 'student01', 'last_sign_in': None, 'failure_count': 5, 'flagged': True}
    assert accounts['student02']['failure_count'] == 0


def test_rule_update_validates_and_requires_csrf(client):
    assert admin_sign_in(client).status_code == 204
    path = f'{SETTINGS}/detection-rule'
    rule = {'failureThreshold': 3, 'windowMinutes': 8}
    assert client.patch(path, json=rule).status_code == 403
    for threshold, minutes in [(True, 8), (1, 8), (51, 8), (3, 0), (3, 1441), (3, '8')]:
        assert client.patch(path, json={'failureThreshold': threshold, 'windowMinutes': minutes}, headers=CSRF).status_code == 400
    assert client.patch(path, json=rule, headers=CSRF).json == rule
    assert client.get(path).json == rule


def test_block_api_applies_to_new_sign_ins(client):
    assert admin_sign_in(client).status_code == 204
    path = f'{SETTINGS}/sign-in-blocks'
    data = {'type': 'account', 'target': ' STUDENT01 '}
    assert client.post(path, json=data).status_code == 403
    added = client.post(path, json=data, headers=CSRF)
    assert added.status_code == 201
    assert added.json['target'] == 'student01'
    assert isinstance(added.json['id'], str) and added.json['createdAt'].endswith('Z')
    assert client.get(path).json == [added.json]
    duplicate = client.post(path, json=data, headers=CSRF)
    assert duplicate.status_code == 200 and duplicate.json == added.json
    assert client.post(path, json={'type': 'ip', 'target': '192.0.2.1/24'}, headers=CSRF).status_code == 400
    credentials = {'username': 'student01', 'password': STUDENT_PASSWORD}
    assert client.post('/api/sis/sign-in', json=credentials).status_code == 403
    assert client.get('/api/events?limit=1').json[0]['failure_reason'] == 'blocked'
    assert client.delete(f"{path}/{added.json['id']}", headers=CSRF).status_code == 204
    assert client.get(path).json == []
    assert client.post('/api/lms/sign-in', json=credentials).status_code == 200
