from concurrent.futures import ThreadPoolExecutor

import psycopg
from psycopg.rows import dict_row

from backend.app.events import record_attempt


def failure(db, username='student01', system='SIS'):
    return record_attempt(system, username, None, '192.0.2.1', None, False, 'wrong_password', db=db)


def test_fifth_failure_flags_and_resets_the_count(db):
    attempts = [failure(db, ' Student01 ' if i % 2 else 'student01', 'LMS' if i % 2 else 'SIS') for i in range(6)]
    assert [attempt['flagged'] for attempt in attempts] == [False, False, False, False, True, False]
    assert db.execute(
        'SELECT rule_failure_threshold, rule_window_minutes FROM login_events WHERE flagged'
    ).fetchone() == {'rule_failure_threshold': 5, 'rule_window_minutes': 10}


def test_failures_outside_the_window_and_other_accounts_do_not_count(db):
    attempt = failure(db)
    db.execute("UPDATE login_events SET occurred_at = now() - interval '11 minutes' WHERE id = %s", (attempt['id'],))
    failure(db, 'student02')
    assert not any(failure(db)['flagged'] for _ in range(4))
    assert failure(db)['flagged']


def test_updated_rule_and_successes(db):
    db.execute('UPDATE detection_rule SET failure_threshold = %s, window_minutes = %s', (2, 3))
    assert not failure(db)['flagged']
    record_attempt('SIS', 'student01', None, '192.0.2.1', None, True, None, db=db)
    assert failure(db)['flagged']
    assert db.execute('SELECT rule_window_minutes AS minutes FROM login_events WHERE flagged').fetchone()['minutes'] == 3


def test_same_account_concurrent_failures_get_one_flag(db, database_options):
    def send_failure(_):
        with psycopg.connect(**database_options, row_factory=dict_row) as conn:
            return failure(conn)['flagged']

    with ThreadPoolExecutor(max_workers=5) as executor:
        assert sum(executor.map(send_failure, range(5))) == 1
