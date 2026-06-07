# Invoicer

Self-hosted invoice and quote generator for freelancers. MIT licensed — run it on your machine, keep your data.

## Features

- Clients, invoices, and quotes with auto-numbering
- PDF export (ReportLab)
- Business profile with payment instructions on PDFs
- JWT authentication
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
| `DATABASE_URL` | backend `.env` | Default `sqlite:///./invoicer.db` |
| `CORS_ORIGINS` | backend `.env` | Comma-separated frontend URLs |
| `NEXT_PUBLIC_API_URL` | frontend `.env.local` | Backend URL (default `http://localhost:8000`) |

## Docker

```bash
export JWT_SECRET=$(openssl rand -hex 32)
docker compose up --build
```

Backend: [http://localhost:8000](http://localhost:8000) · Frontend: [http://localhost:3000](http://localhost:3000)

## API

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
- `GET/PUT /api/profile` — business settings (including payment instructions)
- `GET/POST/PUT/DELETE /api/clients`
- `GET/POST/PUT/DELETE /api/invoices`
- `GET /api/invoices/{id}/pdf`
- `GET /api/usage` — always unlimited in v0.1

## Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** FastAPI, SQLAlchemy, SQLite, ReportLab
- **Auth:** JWT bearer tokens

## License

MIT — see [LICENSE](LICENSE).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).