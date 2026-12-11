from backend.app import auth
from backend.app.blocks import add_block, list_blocks, remove_block


def attempt(db, username, ip):
    return auth.attempt_sign_in(db, 'SIS', username, '123456', ip, None, role='student')[2]


def test_account_block_precedes_password_verification_from_any_ip(db, monkeypatch):
    add_block(db, 'account', ' Student01 ', None)

    def should_not_verify(*args, **kwargs):
        raise AssertionError('A blocked sign-in should not verify a password')

    monkeypatch.setattr(auth, 'verify_password', should_not_verify)
    assert attempt(db, 'STUDENT01', '192.0.2.10') == 'blocked'
    assert attempt(db, 'student01', '2001:db8::1') == 'blocked'
    assert db.execute("SELECT count(*) AS total FROM login_events WHERE failure_reason = 'blocked'").fetchone()['total'] == 2


def test_ip_block_matches_any_account_and_ipv4_mapped_addresses(db):
    block, created = add_block(db, 'ip', '::ffff:192.0.2.10', None)
    assert created and block['target'] == '192.0.2.10'
    assert add_block(db, 'ip', '192.0.2.10', None) == (block, False)
    assert attempt(db, 'student01', '192.0.2.10') == 'blocked'
    assert attempt(db, 'student02', '::ffff:192.0.2.10') == 'blocked'
    assert attempt(db, 'student02', '192.0.2.11') is None


def test_removing_one_block_leaves_the_other_in_effect(db):
    actor = auth.find_account(db, 'test.admin')['id']
    account, _ = add_block(db, 'account', 'student01', actor)
    address, _ = add_block(db, 'ip', '192.0.2.10', actor)
    remove_block(db, account['id'], actor)
    assert list_blocks(db) == [address]
    assert attempt(db, 'student01', '192.0.2.10') == 'blocked'
    remove_block(db, address['id'], actor)
    assert attempt(db, 'student01', '192.0.2.10') is None
    assert db.execute('SELECT count(*) AS total FROM sign_in_blocks WHERE removed_by = %s', (actor,)).fetchone()['total'] == 2
