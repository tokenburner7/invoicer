# Invoicer

Self-hosted invoice and quote generator for freelancers. MIT licensed — run it on your machine, keep your data.

## Features

- Clients, invoices, and quotes with auto-numbering
- PDF export (ReportLab)
- Email invoices to clients (SMTP)
- Password reset via email (SMTP)
- Duplicate documents
- Business profile with payment instructions on PDFs
- JWT authentication with HttpOnly cookies
- Unlimited documents (no freemium limits)

## Quick start (development)

**Prerequisites:** Python 3.12+, Node.js 22+

**Backend:**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set JWT_SECRET before production
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account at `/signup`.

> **Schema changes:** If you upgraded from an older build, delete `backend/invoicer.db` and restart so SQLite tables are recreated.

## Configuration

| Variable | Where | Description |
|----------|-------|-------------|
| `JWT_SECRET` | backend `.env` | **Required in production.** Generate with `openssl rand -hex 32` |
| `PRODUCTION` | backend `.env` | Set `true` to enforce a strong `JWT_SECRET` at startup |
| `APP_URL` | backend `.env` | Public frontend URL for password-reset links (e.g. `https://invoices.example.com`) |
| `DATABASE_URL` | backend `.env` | Default `sqlite:///./invoicer.db` |
| `CORS_ORIGINS` | backend `.env` | Comma-separated frontend URLs (Docker: `${CORS_ORIGINS:-http://localhost:3000}`) |
| `SMTP_HOST` | backend `.env` | SMTP server for invoice email and password reset |
| `SMTP_PORT` | backend `.env` | Default `587` |
| `SMTP_USER` | backend `.env` | SMTP username (optional if server allows relay) |
| `SMTP_PASSWORD` | backend `.env` | SMTP password |
| `SMTP_FROM` | backend `.env` | From address (required when `SMTP_HOST` is set) |
| `SMTP_TLS` | backend `.env` | Use STARTTLS (default `true`) |
| `API_URL` | frontend `.env.local` | Server-side backend URL for API proxy (default `http://127.0.0.1:8000`) |
| `COOKIE_SECURE` | both `.env` | Set `true` behind HTTPS in production |

Email features (send invoice, forgot password) return HTTP 503 until SMTP is configured.

## Docker

```bash
export JWT_SECRET=$(openssl rand -hex 32)
export CORS_ORIGINS=http://localhost:3000   # add your public URL if not localhost
export APP_URL=http://localhost:3000
# Optional SMTP:
# export SMTP_HOST=smtp.example.com SMTP_FROM=invoices@example.com SMTP_USER=... SMTP_PASSWORD=...
docker compose up --build
```

Backend: [http://localhost:8000](http://localhost:8000) · Frontend: [http://localhost:3000](http://localhost:3000)

## API

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` · `POST /api/auth/logout`
- `POST /api/auth/forgot-password` · `POST /api/auth/reset-password`
- `GET/PUT /api/profile` — business settings (including payment instructions)
- `GET/POST/PUT/DELETE /api/clients`
- `GET/POST/PUT/DELETE /api/invoices`
- `POST /api/invoices/{id}/duplicate`
- `POST /api/invoices/{id}/send` — email PDF to client (SMTP)
- `GET /api/invoices/{id}/pdf`

## Publish to GitHub

v0.2 is ready to ship as FOSS. From the project root:

```bash
git remote add origin https://github.com/YOUR_USER/invoicer.git
git push -u origin main
git push origin v0.2.0
```

Create the empty repository on GitHub first (no README license — this repo already includes MIT `LICENSE`). Replace `YOUR_USER/invoicer` with your repo path.

Suggested repo topics: `invoicing`, `freelance`, `self-hosted`, `fastapi`, `nextjs`.

## Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** FastAPI, SQLAlchemy, SQLite, ReportLab
- **Auth:** HttpOnly session cookie (proxied via Next.js); JWT also accepted as Bearer for API clients

## License

MIT — see [LICENSE](LICENSE).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).