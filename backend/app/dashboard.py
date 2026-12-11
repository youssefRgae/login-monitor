from datetime import UTC

from flask import Blueprint, abort, g, jsonify, request

from .admin import admin_required
from .blocks import add_block, list_blocks, remove_block
from .db import connection


dashboard = Blueprint('dashboard', __name__, url_prefix='/api')


def iso_timestamp(value):
    return value.astimezone(UTC).isoformat().replace('+00:00', 'Z') if value else None


@dashboard.get('/events')
@admin_required
def events():
    try:
        limit = int(request.args.get('limit', '500'))
    except ValueError:
        abort(400)
    if limit < 1:
        abort(400)
    with connection() as db:
        rows = db.execute(
            '''SELECT id, username, source_ip, occurred_at, success, system, failure_reason,
                      flagged, rule_failure_threshold, rule_window_minutes
               FROM login_events WHERE system IN ('SIS', 'LMS')
               ORDER BY occurred_at DESC, id DESC LIMIT %s''',
            (min(limit, 2000),),
        ).fetchall()
    return jsonify([event_json(row) for row in rows])


def event_json(row):
    event = {
        'id': str(row['id']), 'username': row['username'], 'source_ip': str(row['source_ip']),
        'occurred_at': iso_timestamp(row['occurred_at']), 'result': 'success' if row['success'] else 'failure',
        'system': row['system'], 'failure_reason': row['failure_reason'], 'flagged': row['flagged'],
    }
    if row['flagged']:
        event['detection_rule'] = rule_json(row['rule_failure_threshold'], row['rule_window_minutes'])
    return event


@dashboard.get('/accounts')
@admin_required
def accounts():
    with connection() as db:
        rows = db.execute(
            '''SELECT a.username, max(e.occurred_at) FILTER (WHERE e.success) AS last_sign_in,
                      count(*) FILTER (WHERE NOT e.success) AS failure_count,
                      coalesce(bool_or(e.flagged), false) AS flagged
               FROM accounts a LEFT JOIN login_events e ON e.account_id = a.id AND e.system IN ('SIS', 'LMS')
               WHERE a.role = 'student'
               GROUP BY a.id ORDER BY lower(a.username)''',
        ).fetchall()
    for row in rows:
        row['last_sign_in'] = iso_timestamp(row['last_sign_in'])
    return jsonify(rows)


def rule_json(threshold, minutes):
    return {'failureThreshold': threshold, 'windowMinutes': minutes}


@dashboard.get('/settings/detection-rule')
@admin_required
def detection_rule():
    with connection() as db:
        row = db.execute('SELECT failure_threshold, window_minutes FROM detection_rule WHERE id = true').fetchone()
    return jsonify(rule_json(row['failure_threshold'], row['window_minutes']))


@dashboard.patch('/settings/detection-rule')
@admin_required
def update_rule():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        abort(400)
    threshold, minutes = body.get('failureThreshold'), body.get('windowMinutes')
    if type(threshold) is not int or not 2 <= threshold <= 50:
        abort(400)
    if type(minutes) is not int or not 1 <= minutes <= 1440:
        abort(400)
    with connection() as db:
        db.execute(
            'UPDATE detection_rule SET failure_threshold = %s, window_minutes = %s, updated_at = now() WHERE id = true',
            (threshold, minutes),
        )
    return jsonify(rule_json(threshold, minutes))


def block_json(row):
    return {'id': str(row['id']), 'type': row['type'], 'target': row['target'], 'createdAt': iso_timestamp(row['created_at'])}


@dashboard.get('/settings/sign-in-blocks')
@admin_required
def blocks():
    with connection() as db:
        rows = list_blocks(db)
    return jsonify([block_json(row) for row in rows])


@dashboard.post('/settings/sign-in-blocks')
@admin_required
def create_block():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        abort(400)
    try:
        with connection() as db:
            row, added = add_block(db, body.get('type'), body.get('target'), g.admin['id'])
    except ValueError:
        abort(400)
    return jsonify(block_json(row)), 201 if added else 200


@dashboard.delete('/settings/sign-in-blocks/<int:block_id>')
@admin_required
def delete_block(block_id):
    if not 1 <= block_id <= 9223372036854775807:
        abort(404)
    with connection() as db:
        remove_block(db, block_id, g.admin['id'])
    return '', 204
