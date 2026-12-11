from argon2 import PasswordHasher

from backend.app.auth import PASSWORD_HASHER, find_account, verify_password

STUDENT_PASSWORD = '123456'


def test_correct_password_and_canonical_lookup(db):
    account = find_account(db, '  STUDENT01  ')
    assert account['username'] == 'student01'
    assert verify_password(db, account, STUDENT_PASSWORD) is None


def test_wrong_password(db):
    assert verify_password(db, find_account(db, 'student01'), 'incorrect') == 'wrong_password'


def test_unknown_account_uses_argon2(db, monkeypatch):
    seen = []
    original = PasswordHasher.verify

    def verify(self, password_hash, password):
        seen.append(password_hash.startswith('$argon2id$'))
        return original(self, password_hash, password)

    monkeypatch.setattr(PasswordHasher, 'verify', verify)
    assert verify_password(db, find_account(db, 'missing'), 'incorrect') == 'unknown_account'
    assert seen == [True]


def test_inactive_account(db):
    assert verify_password(db, find_account(db, 'inactive'), STUDENT_PASSWORD) == 'inactive'


def test_success_rehashes_an_outdated_hash(db):
    old_hash = PasswordHasher(time_cost=1, memory_cost=8192, parallelism=1).hash(STUDENT_PASSWORD)
    db.execute('UPDATE accounts SET password_hash = %s WHERE username = %s', (old_hash, 'student01'))
    assert verify_password(db, find_account(db, 'student01'), STUDENT_PASSWORD) is None
    saved = find_account(db, 'student01')['password_hash']
    assert saved != old_hash
    assert not PASSWORD_HASHER.check_needs_rehash(saved)
