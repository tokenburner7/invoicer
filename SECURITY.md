# Security

## Supported versions

| Version | Supported |
|---------|-----------|
| 0.2.x   | Yes       |
| 0.1.x   | Best effort |

## Reporting a vulnerability

Please report security issues privately rather than opening a public issue.

- **GitHub:** Security → **Report a vulnerability** on the repository page (after publish)
- Do not disclose exploitable details in public issues

## Self-hosting checklist

- Set a strong `JWT_SECRET` (e.g. `openssl rand -hex 32`) and `PRODUCTION=true` on the internet
- Use HTTPS with a reverse proxy; set `COOKIE_SECURE=true`, `APP_URL`, and `CORS_ORIGINS`
- Configure SMTP for email features; restrict SMTP credentials
- Keep dependencies updated (`pip install -r requirements.txt`, `npm ci`)
- Back up your SQLite database (`invoicer.db` or Docker volume `invoicer_data`)
- Do not commit `.env` files

## Known limitations

- **JWT sessions** are revoked on logout and password reset via `token_version`. Stolen tokens still work until expiry if never logged out — use short `JWT_EXPIRE_MINUTES` if that matters.
- **Rate limiting** is in-memory per process (sufficient for single-instance self-hosting).
- **SQLite** numbering uses app-level retries; multi-worker deployments should use a single backend worker or external DB with proper locking.
- **OpenAPI docs** (`/docs`) are disabled when `PRODUCTION=true`.