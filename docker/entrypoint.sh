#!/bin/bash
set -eu

if [ "$#" -gt 0 ]; then
    exec "$@"
fi

echo "Checking Nginx configuration..."
nginx -t

echo "Starting Gunicorn..."

gunicorn \
    --workers 2 \
    --user www-data \
    --group www-data \
    --bind 127.0.0.1:8000 \
    --timeout 30 \
    --access-logfile - \
    --error-logfile - \
    backend.wsgi:app &

GUNICORN_PID=$!

echo "Starting Nginx..."

nginx -g 'daemon off;' &
NGINX_PID=$!

shutdown_services() {
    echo "Stopping services..."
    kill -TERM "$GUNICORN_PID" 2>/dev/null || true
    kill -QUIT "$NGINX_PID" 2>/dev/null || true
    wait "$GUNICORN_PID" 2>/dev/null || true
    wait "$NGINX_PID" 2>/dev/null || true
}

trap 'shutdown_services; exit 0' SIGTERM SIGINT

STATUS=0
wait -n || STATUS=$?

shutdown_services

if [ "$STATUS" -eq 0 ]; then
    STATUS=1
fi

exit "$STATUS"
