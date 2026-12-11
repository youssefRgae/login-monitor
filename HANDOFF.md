# Backend handoff

## Current demo

Open **Settings → Sign-in blocks** to block or unblock an exact username or IP
address. **Accounts** links to the form with a username filled in, and the
sign-in attempt dialog can fill in either target. Demo blocks persist in the
current browser. The sign-in form denies requests that match either target.
Use its **Demo source IP** control to test IP blocks. The default test address
is `192.0.2.10`.

The dashboard's direct routes and **Skip to dashboard** are part of the demo.
Flask must enforce live access through server-side authentication and authorization.

## Connect Flask

Set `VITE_EVENTS_SOURCE=api` in `frontend/.env.local` and restart Vite. Serve or
proxy `/api` on the frontend origin. With that setting, the frontend reads and
writes blocks through Flask and submits sign-in credentials to the sign-in API.

| Method and endpoint | Request | Successful response |
| --- | --- | --- |
| `GET /api/settings/sign-in-blocks` | Admin session | `200` and an array of active block records |
| `POST /api/settings/sign-in-blocks` | Admin session and `{ "type": "ip", "target": "192.0.2.10" }` | `201` for a new block or `200` for an existing match, with the active record |
| `DELETE /api/settings/sign-in-blocks/{id}` | Admin session | `204` |
| `POST /api/auth/sign-in` | `{ "username": "student07", "password": "…" }` | `204` after establishing a server-issued session |

An account block uses `"type": "account"`. Return each active record with a
string `id`, its canonical `type` and `target`, and an ISO 8601 `createdAt`.

```json
{
  "id": "block-42",
  "type": "account",
  "target": "student07",
  "createdAt": "2026-12-11T12:00:00Z"
}
```

## Enforce the blocks

1. Require an authenticated administrator for block management and the other
   dashboard APIs. Use the application's session and CSRF protection for changes.
2. Store a unique active `(type, target)` pair. Normalize usernames according
   to the authentication system. For this demo that means trimming and matching
   case-insensitively. Parse IPs with Python's `ipaddress` module, canonicalize
   IPv6 and equivalent IPv4-mapped IPv6 addresses, and accept exact addresses.
3. At sign-in, resolve the client IP from the server connection or the configured
   trusted reverse proxy. Normalize both values and check for either active block
   before issuing a session. Return a generic `401` or `403` for a denied attempt
   and record the decision internally without logging credentials.
4. Connect the frontend dashboard guard and Sign out action to server session
   verification and revocation. A block applies to new sign-ins. Session expiry
   and revocation govern sessions that were already issued.

Verify that an account block applies across IPs, an IP block applies across
accounts, and removing one block still leaves any other matching block in effect.
Also verify that non-admins cannot read or modify the block list.

The [README](README.md) contains the detection rule endpoint contract.
