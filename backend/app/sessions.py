from flask import abort, current_app, g, request, session
from werkzeug.exceptions import TooManyRequests

from .auth import attempt_sign_in, find_account
from .blocks import normalize_ip
from .db import connection
from .events import record_attempt


def credentials():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return '', ''
    username = credential_text(body.get('username')).strip()
    return '' if '\0' in username else username, credential_text(body.get('password'))


def credential_text(value):
    if not isinstance(value, str):
        return ''
    try:
        value.encode('utf-8')
    except UnicodeEncodeError:
        return ''
    return value


def sign_in(system, role, *, csrf_allowed=True):
    username, password = credentials()
    user_agent = request.user_agent.string.replace('\0', '')
    ip = client_ip()
    with connection() as db:
        if sign_in_limited(db, ip):
            record_denied_attempt(db, system, username, ip, user_agent)
            return None, 429
        if not csrf_allowed:
            record_denied_attempt(db, system, username, ip, user_agent)
            return None, 403
        account, event, failure = attempt_sign_in(db, system, username, password, ip, user_agent, role=role)

    # Authentication failures must commit the audit record before responding.
    if failure == 'blocked':
        return None, 403
    if event.get('retry_after'):
        g.retry_after = event['retry_after']
        return None, 429
    if failure:
        return None, 401

    session.clear()
    session.update(account_id=account['id'], role=role, system=system, event_id=event['id'])
    session.permanent = True
    return account, None


def client_ip():
    try:
        return normalize_ip(request.remote_addr)
    except ValueError:
        original = request.environ.get('werkzeug.proxy_fix.orig', {})
        return normalize_ip(original.get('REMOTE_ADDR') or '0.0.0.0')


def sign_in_limited(db, ip):
    """Share the rolling IP budget across campus systems and Flask workers."""
    db.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s, 20))', (ip,))
    return db.execute(
        '''SELECT EXISTS (
               SELECT 1 FROM login_events
               WHERE source_ip = %s AND occurred_at >= statement_timestamp() - interval '1 minute'
               OFFSET %s LIMIT 1
           ) AS limited''',
        (ip, current_app.config['SIGN_IN_LIMIT'] - 1),
    ).fetchone()['limited']


def reject_sign_in(status):
    if status == 429:
        raise TooManyRequests(retry_after=g.pop('retry_after', 60))
    abort(status)


def record_denied_attempt(db, system, username, ip, user_agent):
    account = find_account(db, username)
    record_attempt(system, username, account['id'] if account else None, ip, user_agent, False, 'blocked', db=db)


def session_account(system, role):
    if session.get('system') != system or session.get('role') != role:
        return None
    with connection() as db:
        return db.execute(
            '''SELECT id, username, full_name, email, role FROM accounts
               WHERE id = %s AND role = %s AND is_active''',
            (session.get('account_id'), role),
        ).fetchone()


def sign_out(system):
    if session.get('system') == system:
        session.clear()
