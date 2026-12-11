def record_attempt(system, username, account_id, ip, user_agent, success, failure_reason, *, db):
    """Record an attempt and apply the rolling rule in the same transaction."""
    username = username.strip()
    with db.transaction():
        if not success:
            # Serialize failures for the same username across workers and systems.
            db.execute('SELECT pg_advisory_xact_lock(hashtextextended(lower(%s), 322))', (username,))

        attempt = db.execute(
            '''INSERT INTO login_events
               (occurred_at, system, username, account_id, source_ip, user_agent, success, failure_reason)
               VALUES (clock_timestamp(), %s, %s, %s, %s, %s, %s, %s)
               RETURNING id, occurred_at, source_ip, flagged''',
            (system, username, account_id, ip, user_agent, success, failure_reason),
        ).fetchone()

        if not success:
            check_failure_window(db, username, attempt)

    return attempt


def check_failure_window(db, username, attempt):
    rule = db.execute('SELECT failure_threshold, window_minutes FROM detection_rule WHERE id = true').fetchone()
    failure_count = db.execute(
        '''SELECT count(*) AS failures FROM login_events
           WHERE lower(username) = lower(%s) AND NOT success
             AND occurred_at BETWEEN %s - make_interval(mins => %s) AND %s
             AND id > COALESCE((SELECT max(id) FROM login_events WHERE lower(username) = lower(%s) AND flagged), 0)''',
        (username, attempt['occurred_at'], rule['window_minutes'], attempt['occurred_at'], username),
    ).fetchone()['failures']

    if failure_count >= rule['failure_threshold']:
        db.execute(
            '''UPDATE login_events SET flagged = true, rule_failure_threshold = %s, rule_window_minutes = %s
               WHERE id = %s''',
            (rule['failure_threshold'], rule['window_minutes'], attempt['id']),
        )
        attempt['flagged'] = True
