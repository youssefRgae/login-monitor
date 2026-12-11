# Backend handoff

Flask serves the Login Monitor API using the seeded PostgreSQL schema in
`backend/db/schema.sql`. With `VITE_EVENTS_SOURCE=api`, the React adapters use
the same-origin `/api` paths. See [README](README.md) for local setup.

## Sign-in and sessions

| Method and path | Request | Successful response |
| --- | --- | --- |
| POST `/api/auth/sign-in` | `{ "username": "…", "password": "…" }`, admin account | `204` and a session cookie |
| GET `/api/auth/me` | Admin session | `200` with `{ username, name, role }` |
| POST `/api/auth/sign-out` | Session cookie | `204` |
| POST `/api/{system}/sign-in` | `{ "username": "…", "password": "…" }`, student account | `200` with `{ username }` and a session cookie |
| GET `/api/{system}/me` | Student session for `sis` or `lms` | `200` with the student record |
| POST `/api/{system}/sign-out` | Session cookie for that system | `204` |

Campus `{system}` is `sis` or `lms`. The browser carries one Flask-signed
session at a time. Each successful sign-in replaces it with that system's
account, role and sign-in event. The cookie is HttpOnly, SameSite=Lax and Secure
outside debug mode. It expires eight hours after issue. Sign-out clears the
matching cookie in that browser. Disabling an account also blocks its existing
session from protected endpoints.

Unknown, inactive, wrong-password and wrong-role sign-ins return the same
generic `401`. Flask verifies an Argon2id dummy hash for unknown usernames.
A matching account or IP block returns `403` before credential verification.
The dashboard endpoints return `401` when signed out and `403` when the
session cannot authorize administrator access. State-changing admin requests,
including admin sign-in and sign-out, require `X-Requested-With: fetch`.

The campus record follows `findStudent()` in
`frontend/src/data/campusDirectory.js`. It adds `currentSignIn` and
`previousSignIn`, each with `{ occurred_at, source_ip }` when available.
Both refer to successful attempts on that system. SIS records come from the
student, enrollment, course and tuition tables. LMS progress comes from
enrollments. `recentGrades` is empty until assignment-grade data is available.
The LMS coursework and announcements still use frontend demo data.

## Dashboard and settings

| Method and path | Request | Successful response |
| --- | --- | --- |
| GET `/api/events` | Optional `limit`, default 500, capped at 2,000 | Newest SIS/LMS events first |
| GET `/api/accounts` | Admin session | Student records with `username`, `last_sign_in`, `failure_count` and `flagged` |
| GET `/api/settings/detection-rule` | Admin session | `{ failureThreshold, windowMinutes }` |
| PATCH `/api/settings/detection-rule` | The same two fields as integers | `200` with the saved rule |
| GET `/api/settings/sign-in-blocks` | Admin session | Array of active blocks |
| POST `/api/settings/sign-in-blocks` | `{ "type": "ip", "target": "192.0.2.10" }` or `type: "account"` with a username | `201` for a new block or `200` for an existing match, with the active record |
| DELETE `/api/settings/sign-in-blocks/{id}` | Admin session | `204` |

Each event includes `id`, `username`, `source_ip`, `occurred_at`, `result`
(`success` or `failure`), `system`, `failure_reason` and `flagged`. Flagged
events also carry a `detection_rule` snapshot. The Activity Feed can show
triggering failures from the loaded SIS/LMS history. Older rows outside its
fetch limit and admin attempts are absent from that view.

The rule defaults to five failures on the same case-insensitive username
within ten minutes. Its inclusive window counts failures across sign-in
endpoints. Each flag starts a new count. A successful attempt does not
reset it. PostgreSQL serializes failures for the same username and records
the flag and its rule snapshot in the same transaction. Changes apply to
subsequent attempts. Valid ranges are 2–50 failures and 1–1,440 minutes.

Each block returns a string `id`, canonical `type` and `target`, and ISO
8601 `createdAt`. Account targets are trimmed and lower-cased. IP targets
are exact addresses, with IPv4-mapped IPv6 normalized to IPv4. Account and
IP blocks apply independently to new sign-ins. Removing a block preserves
its database audit record. The administrator display profile still saves
to browser storage.

## Audit and deployment

All three sign-in endpoints write their attempt to `login_events` before
responding. Passwords are verified in memory. The internal failure reasons
are `wrong_password`, `unknown_account`, `inactive` and `blocked`.
CSRF-denied admin sign-ins and rate-limited sign-ins are recorded as
`blocked`; their HTTP responses are `403` and `429` respectively.

`SIGN_IN_LIMIT` defaults to 20 attempts per IP in a rolling minute across all
three endpoints. It is shared across workers through PostgreSQL and includes
denied attempts. A `429` response includes `Retry-After: 60`. API responses
send `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and
`X-Frame-Options: DENY`. JSON responses and sign-out responses use
`Cache-Control: no-store`.

Set `SECRET_KEY` and the `DB_*` variables in the environment. `DB_POOL_MAX`
sets the per-worker connection limit. The default source IP comes from the
connection. Set `TRUST_PROXY=1` only when Flask is reachable exclusively
through the trusted proxy that controls the forwarded client address.

For the later VM deployment, keep `/api` on the frontend's HTTPS origin and
point Gunicorn at `backend.wsgi:app`. Flask is ready for local use. VM, Nginx,
Docker, Kubernetes and hybrid deployment are future stages.
