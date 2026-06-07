# Security

## Supported versions

| Version | Supported |
|---------|-----------|
| 0.2.x   | Yes       |
| 0.1.x   | Best effort |

## Reporting a vulnerability

Please report security issues privately rather than opening a public issue.

If this repository is hosted on GitHub, use **Security → Report a vulnerability** on the repository page. Otherwise, contact the maintainers directly.

## Self-hosting checklist

- Set a strong `JWT_SECRET` (e.g. `openssl rand -hex 32`).
- Do not expose the app to the internet without HTTPS and a reverse proxy.
- Keep dependencies updated.
- Back up your SQLite database (`invoicer.db`) regularly.