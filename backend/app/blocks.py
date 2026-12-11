from ipaddress import ip_address


def normalize_ip(value):
    if not isinstance(value, str) or '%' in value:
        raise ValueError('Expected an exact IPv4 or IPv6 address')
    address = ip_address(value.strip())
    return str(getattr(address, 'ipv4_mapped', None) or address)


def normalize_target(kind, target):
    if not isinstance(target, str) or not target.strip() or '\x00' in target:
        raise ValueError('Invalid sign-in block target')
    if kind == 'account':
        return target.strip().lower()
    if kind == 'ip':
        return normalize_ip(target)
    raise ValueError('Invalid sign-in block type')


def is_blocked(db, username, ip):
    return db.execute(
        '''SELECT EXISTS (SELECT 1 FROM sign_in_blocks WHERE removed_at IS NULL
           AND ((type = 'account' AND target = lower(%s)) OR (type = 'ip' AND target = %s))) AS blocked''',
        (username.strip(), normalize_ip(ip)),
    ).fetchone()['blocked']


def list_blocks(db):
    return db.execute(
        'SELECT id, type, target, created_at FROM sign_in_blocks WHERE removed_at IS NULL ORDER BY id DESC'
    ).fetchall()


def add_block(db, kind, target, actor_id):
    target = normalize_target(kind, target)
    while True:
        row = db.execute(
            '''INSERT INTO sign_in_blocks (type, target, created_by) VALUES (%s, %s, %s)
               ON CONFLICT (type, target) WHERE removed_at IS NULL DO NOTHING
               RETURNING id, type, target, created_at''',
            (kind, target, actor_id),
        ).fetchone()
        if row:
            return row, True
        # The conflicting block may have been removed since the insert.
        existing = db.execute(
            '''SELECT id, type, target, created_at FROM sign_in_blocks
               WHERE type = %s AND target = %s AND removed_at IS NULL''',
            (kind, target),
        ).fetchone()
        if existing:
            return existing, False


def remove_block(db, block_id, actor_id):
    db.execute(
        '''UPDATE sign_in_blocks SET removed_at = now(), removed_by = %s
           WHERE id = %s AND removed_at IS NULL''',
        (actor_id, block_id),
    )
