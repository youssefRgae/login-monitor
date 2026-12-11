from conftest import ADMIN_PASSWORD, STUDENT_PASSWORD


def test_sis_me_and_system_scope(client, db):
    db.execute(
        '''INSERT INTO students (account_id, student_number, program, level, cumulative_gpa)
           SELECT id, '2401', 'Information Technology', 3, 3.5 FROM accounts WHERE username = 'student01' ''',
    )
    assert client.get('/api/sis/me').status_code == 401
    payload = {'username': ' STUDENT01 ', 'password': STUDENT_PASSWORD}
    response = client.post('/api/sis/sign-in', json=payload)
    assert response.status_code == 200
    assert response.json == {'username': 'student01'}
    assert 'HttpOnly' in response.headers['Set-Cookie']
    assert 'SameSite=Lax' in response.headers['Set-Cookie']
    record = client.get('/api/sis/me').json
    assert record['studentId'] == '2401'
    assert record['cumulativeGpa'] == 3.5
    assert record['currentSignIn']['source_ip'] == '127.0.0.1'
    assert record['previousSignIn'] is None
    assert client.get('/api/lms/me').status_code == 401
    assert client.post('/api/lms/sign-out').status_code == 204
    assert client.get('/api/sis/me').status_code == 200
    assert client.post('/api/sis/sign-in', json=payload).status_code == 200
    assert client.get('/api/sis/me').json['previousSignIn'] == record['currentSignIn']
    assert client.post('/api/lms/sign-in', json=payload).status_code == 200
    assert client.get('/api/lms/me').json['previousSignIn'] is None
    assert client.get('/api/sis/me').status_code == 401
    assert client.post('/api/lms/sign-out').status_code == 204
    assert client.get('/api/lms/me').status_code == 401


def test_all_campus_attempts_are_audited(client, db):
    responses = [
        client.post('/api/lms/sign-in', json={'username': 'student01', 'password': 'wrong'}),
        client.post('/api/lms/sign-in', json={'username': 'unknown', 'password': 'wrong'}),
        client.post('/api/lms/sign-in', json={'username': 'test.admin', 'password': ADMIN_PASSWORD}),
        client.post('/api/lms/sign-in', json=[]),
    ]
    assert all(response.status_code == 401 and response.json == responses[0].json for response in responses)
    assert db.execute('SELECT count(*) AS n FROM login_events WHERE system = %s AND NOT success', ('LMS',)).fetchone()['n'] == 4
