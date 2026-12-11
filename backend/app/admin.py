from functools import wraps

from flask import Blueprint, abort, g, jsonify, request, session

from .sessions import reject_sign_in, session_account, sign_in, sign_out


admin = Blueprint('admin', __name__, url_prefix='/api/auth')


def has_csrf_header():
    return request.headers.get('X-Requested-With') == 'fetch'


def admin_required(view):
    @wraps(view)
    def authorized(*args, **kwargs):
        if not session.get('account_id'):
            abort(401)
        account = session_account('ADMIN', 'admin')
        if account is None:
            abort(403)
        if request.method in {'POST', 'PATCH', 'DELETE'} and not has_csrf_header():
            abort(403)
        g.admin = account
        return view(*args, **kwargs)
    return authorized


@admin.post('/sign-in')
def admin_sign_in():
    _, status = sign_in('ADMIN', 'admin', csrf_allowed=has_csrf_header())
    if status:
        reject_sign_in(status)
    return '', 204


@admin.get('/me')
@admin_required
def admin_me():
    return jsonify(username=g.admin['username'], name=g.admin['full_name'], role=g.admin['role'])


@admin.post('/sign-out')
def admin_sign_out():
    if not has_csrf_header():
        abort(403)
    sign_out('ADMIN')
    return '', 204
