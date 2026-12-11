from secrets import token_urlsafe

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from .blocks import is_blocked, normalize_ip
from .events import lockout_remaining, record_attempt


PASSWORD_HASHER = PasswordHasher()
DUMMY_HASH = PASSWORD_HASHER.hash(token_urlsafe())


def find_account(db, username):
    return db.execute(
        '''SELECT id, username, full_name, email, role, is_active, password_hash
           FROM accounts WHERE lower(username) = lower(%s)''',
        (username.strip(),),
    ).fetchone()


def verify_password(db, account, password, *, role=None):
    """Return a private failure reason, or None for valid credentials."""
    stored_hash = account['password_hash'] if account else DUMMY_HASH
    try:
        matches = PASSWORD_HASHER.verify(stored_hash, password)
    except (VerificationError, InvalidHashError):
        matches = False

    if account is None:
        return 'unknown_account'
    if not account['is_active']:
        return 'inactive'
    if not matches or (role is not None and account['role'] != role):
        return 'wrong_password'

    if PASSWORD_HASHER.check_needs_rehash(stored_hash):
        db.execute(
            '''UPDATE accounts SET password_hash = %s, updated_at = now()
               WHERE id = %s AND password_hash = %s''',
            (PASSWORD_HASHER.hash(password), account['id'], stored_hash),
        )
    return None


def attempt_sign_in(db, system, username, password, ip, user_agent, *, role):
    """Evaluate and record a sign-in before the caller can issue a session."""
    username = username.strip()
    ip = normalize_ip(ip)
    account = find_account(db, username)
    if is_blocked(db, username, ip):
        failure = 'blocked'
    elif lockout_remaining(db, username):
        failure = 'locked'
    else:
        failure = verify_password(db, account, password, role=role)
        if failure is None and is_blocked(db, username, ip):
            failure = 'blocked'

    event = record_attempt(
        system, username, account['id'] if account else None, ip, user_agent,
        failure is None, failure, db=db,
    )
    # The failure that reaches the rule's threshold starts the lockout straight away.
    if failure == 'locked' or event['flagged']:
        event['retry_after'] = lockout_remaining(db, username)
    return account, event, failure
