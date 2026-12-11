from flask import current_app


def connection():
    """Borrow a connection and commit on successful exit or roll back on error."""
    pool = current_app.extensions['database_pool']
    pool.open()
    return pool.connection()
