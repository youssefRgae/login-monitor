from conftest import STUDENT_PASSWORD


def sign_in(client, username, password, system='sis'):
    return client.post(f'/api/{system}/sign-in', json={'username': username, 'password': password})


def test_fifth_failure_locks_with_retry_after(client):
    for _ in range(4):
        assert sign_in(client, 'student01', 'wrong').status_code == 401
    locked = sign_in(client, 'student01', 'wrong')
    assert locked.status_code == 429
    assert 590 <= int(locked.headers['Retry-After']) <= 600


def test_locked_account_refuses_correct_password_on_every_system(client, db):
    for _ in range(5):
        sign_in(client, 'student01', 'wrong')
    for system in ('sis', 'lms'):
        assert sign_in(client, 'student01', STUDENT_PASSWORD, system).status_code == 429
    reasons = [row['failure_reason'] for row in db.execute(
        "SELECT failure_reason FROM login_events WHERE username = 'student01' ORDER BY id").fetchall()]
    assert reasons[-2:] == ['locked', 'locked']
    # Attempts made during the lockout do not raise further flags.
    assert db.execute("SELECT count(*) AS n FROM login_events WHERE flagged").fetchone()['n'] == 1
    # Other accounts are unaffected.
    assert sign_in(client, 'student02', STUDENT_PASSWORD).status_code == 200


def test_unknown_username_locks_the_same_way(client):
    for _ in range(4):
        assert sign_in(client, 'nobody', 'wrong').status_code == 401
    assert sign_in(client, 'nobody', 'wrong').status_code == 429


def test_lockout_ends_after_the_window(client, db):
    for _ in range(5):
        sign_in(client, 'student01', 'wrong')
    db.execute("UPDATE login_events SET occurred_at = occurred_at - interval '11 minutes'")
    db.commit()
    assert sign_in(client, 'student01', STUDENT_PASSWORD).status_code == 200
