import atexit
import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from psycopg import OperationalError
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix

from .admin import admin
from .campus import campus
from .dashboard import dashboard
from .db import connection


def create_app(overrides=None):
    load_dotenv(Path(__file__).resolve().parents[2] / '.env')
    app = Flask(__name__)
    app.config.from_mapping(
        SECRET_KEY=os.environ.get('SECRET_KEY'),
        DB_OPTIONS={
            'host': os.environ.get('DB_HOST', '127.0.0.1'),
            'port': os.environ.get('DB_PORT', '5432'),
            'dbname': os.environ.get('DB_NAME'),
            'user': os.environ.get('DB_USER'),
            'password': os.environ.get('DB_PASSWORD'),
        },
        DB_POOL_MAX=int(os.environ.get('DB_POOL_MAX', '8')),
        SIGN_IN_LIMIT=int(os.environ.get('SIGN_IN_LIMIT', '20')),
        TRUST_PROXY=os.environ.get('TRUST_PROXY') == '1',
        PROPAGATE_EXCEPTIONS=False,
        ACADEMIC_CURRENT_TERM=os.environ.get('ACADEMIC_CURRENT_TERM', 'Fall 2026'),
        ACADEMIC_PREVIOUS_TERM=os.environ.get('ACADEMIC_PREVIOUS_TERM', 'Spring 2026'),
        SESSION_COOKIE_NAME='login_monitor_session',
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE='Lax',
        SESSION_REFRESH_EACH_REQUEST=False,
        PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
    )
    if overrides:
        app.config.update(overrides)
    if 'SESSION_COOKIE_SECURE' not in (overrides or {}):
        # Secure by default outside debug. Set SESSION_COOKIE_SECURE=0 only for plain-HTTP
        # lab setups such as the Stage 1 VM on http://localhost:8080.
        configured = os.environ.get('SESSION_COOKIE_SECURE', '').strip()
        app.config['SESSION_COOKIE_SECURE'] = configured != '0' if configured else not app.debug
    if not app.secret_key:
        raise RuntimeError('Set SECRET_KEY before starting Login Monitor.')
    if not app.config['DB_OPTIONS'].get('dbname'):
        raise RuntimeError('Set DB_NAME before starting Login Monitor.')
    if app.config['SIGN_IN_LIMIT'] < 1:
        raise RuntimeError('SIGN_IN_LIMIT must be a positive integer.')

    if app.config['TRUST_PROXY']:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)

    # Open on first use so each Gunicorn worker owns its connections.
    app.extensions['database_pool'] = ConnectionPool(
        kwargs={**app.config['DB_OPTIONS'], 'row_factory': dict_row, 'connect_timeout': 3},
        min_size=1,
        max_size=app.config['DB_POOL_MAX'],
        timeout=4,
        open=False,
    )
    atexit.register(app.extensions['database_pool'].close)
    app.register_blueprint(campus)
    app.register_blueprint(admin)
    app.register_blueprint(dashboard)

    @app.after_request
    def security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['Referrer-Policy'] = 'no-referrer'
        response.headers['X-Frame-Options'] = 'DENY'
        if response.mimetype == 'application/json' or response.status_code == 204:
            response.headers['Cache-Control'] = 'no-store'
        return response

    @app.errorhandler(HTTPException)
    def http_error(error):
        response = error.get_response()
        response.set_data(app.json.dumps({'error': error.name}))
        response.content_type = 'application/json'
        return response

    def database_ready():
        try:
            with connection() as db:
                db.execute('SELECT 1').fetchone()
        except OperationalError:
            return False
        return True

    @app.get('/api/health')
    def health():
        if not database_ready():
            return jsonify(status='unavailable', database='unavailable'), 503
        return jsonify(status='ok', database='ok')

    @app.get('/readyz')
    def readyz():
        """Readiness probe for Nginx checks, Kubernetes and the startup-time measurement."""
        if not database_ready():
            return jsonify(status='not ready'), 503
        return jsonify(status='ready')

    return app
