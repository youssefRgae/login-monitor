FROM node:22-bookworm-slim AS frontend-build

WORKDIR /build/frontend

COPY frontend/package.json frontend/package-lock.json ./

RUN npm ci

COPY frontend/ ./

RUN VITE_EVENTS_SOURCE=api npm run build


FROM python:3.14-slim-bookworm AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends nginx curl && \
    rm -rf /var/lib/apt/lists/*

COPY backend/requirements-prod.txt ./backend/requirements-prod.txt

RUN python -m pip install -r backend/requirements-prod.txt

COPY backend/ ./backend/

COPY --from=frontend-build /build/frontend/dist/ /var/www/login-monitor/

COPY docker/nginx.conf /etc/nginx/nginx.conf

COPY docker/entrypoint.sh /app/entrypoint.sh

RUN chmod +x /app/entrypoint.sh

EXPOSE 8080

ENTRYPOINT ["/app/entrypoint.sh"]
