# Invoicer

Self-hosted invoice and quote generator for solo freelancers. MIT licensed — run it on your machine, keep your data.

**Current release:** v0.2.1

## Features

- Clients, invoices, and quotes with auto-numbering
- PDF export (ReportLab)
- Email invoices to clients (SMTP)
- Password reset via email (SMTP)
- Duplicate documents
- Business profile with payment instructions on PDFs
- JWT authentication with HttpOnly cookies
- Unlimited documents — no subscriptions, no limits

## Requirements

| Method | You need |
|--------|----------|
| **One-line / Docker install** | [Docker](https://docs.docker.com/get-docker/) with Compose v2 (`docker compose`) |
| **Local development** | Python 3.12+, Node.js 22+ |

## One-line install (Docker)

**Requires Docker.** After you publish this repo to GitHub, replace `YOUR_USER` with your GitHub username:

```bash
curl -fsSL https://raw.githubusercontent.com/YOUR_USER/invoicer/main/scripts/install.sh | bash
```

Or set the repo explicitly (no placeholder edit):

```bash
INVOICER_GITHUB_REPO=https://github.com/YOUR_USER/invoicer.git \
  curl -fsSL https://raw.githubusercontent.com/YOUR_USER/invoicer/main/scripts/install.sh | bash
```

The script will:

1. Clone into `./invoicer` (or use the current repo if you already cloned)
2. Generate `.env` with a random `JWT_SECRET`
3. Run `docker compose up -d --build`
4. Wait for the health check

Open **[http://localhost:3000](http://localhost:3000)** → **Sign up** to create your account.

### Manage the install

```bash
cd invoicer   # or your clone directory

docker compose logs -f      # follow logs
docker compose down         # stop
docker compose up -d        # start again
```

Data is stored in the Docker volume `invoicer_data` (SQLite at `/data/invoicer.db` in the backend container). On the host, Compose names it `invoicer_invoicer_data` when the project directory is `invoicer` (see [Uninstall](#uninstall)).

## Uninstall

### Docker install (one-line or manual)

From your clone directory (e.g. `invoicer/`):

```bash
cd invoicer   # or your clone directory

# Stop and remove containers
docker compose down

# Optional: delete all invoice data (SQLite database)
docker volume rm invoicer_invoicer_data
# If that name fails, list volumes: docker volume ls | grep invoicer

# Optional: remove built images to free disk space
docker compose down --rmi local

# Optional: remove the cloned project folder
cd ..
rm -rf invoicer
```

**Note:** `docker volume rm` permanently deletes your database (clients, invoices, accounts). Skip that step if you might reinstall later and want to keep data.

### Local development

1. Stop the backend (`Ctrl+C` in the uvicorn terminal) and frontend (`Ctrl+C` in the `npm run dev` terminal).
2. Remove dependencies and local data if you no longer need them:

```bash
cd /path/to/invoicer

rm -rf backend/.venv frontend/node_modules frontend/.next
rm -f backend/invoicer.db    # optional — deletes all app data
rm -f backend/.env frontend/.env.local
```

No system-wide install is performed by the dev setup; deleting the project folder removes the application.

## Docker (manual)

From the project root:

```bash
cp .env.example .env
# Edit .env — set JWT_SECRET=$(openssl rand -hex 32) at minimum
docker compose up -d --build
```

- **App:** [http://localhost:3000](http://localhost:3000)
- **API health:** [http://localhost:8000/health](http://localhost:8000/health)

## Local development

**Backend** (terminal 1):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
# Set JWT_SECRET in .env — openssl rand -hex 32
uvicorn app.main:app --reload --port 8000
```

**Frontend** (terminal 2):

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Tests

```bash
cd backend && pip install -r requirements-dev.txt && pytest
cd frontend && npm run lint && npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full development workflow.

> **Schema changes:** If you upgraded from an older build, delete `backend/invoicer.db` and restart so SQLite tables are recreated.

## Configuration

| Variable | Where | Description |
|----------|-------|-------------|
| `JWT_SECRET` | `.env` / `backend/.env` | **Required in production.** `openssl rand -hex 32` |
| `PRODUCTION` | backend | `true` enforces a strong `JWT_SECRET` at startup |
| `APP_URL` | backend | Public frontend URL (password-reset links) |
| `CORS_ORIGINS` | backend | Comma-separated allowed origins |
| `DATABASE_URL` | backend | Default `sqlite:///./invoicer.db` |
| `SMTP_HOST` | backend | SMTP for invoice email + password reset |
| `SMTP_FROM` | backend | From address (required when SMTP is set) |
| `SMTP_USER` / `SMTP_PASSWORD` | backend | Optional SMTP auth |
| `SMTP_PORT` | backend | Default `587` |
| `SMTP_TLS` | backend | Default `true` |
| `API_URL` | frontend `.env.local` | Server-side backend URL (dev: `http://127.0.0.1:8000`) |
| `COOKIE_SECURE` | both | `true` behind HTTPS in production |

Email features return HTTP 503 until SMTP is configured.

### Production checklist

- Set strong `JWT_SECRET` and `PRODUCTION=true`
- Put HTTPS in front (Caddy, nginx, Traefik) and set `APP_URL`, `CORS_ORIGINS`, `COOKIE_SECURE=true`
- Configure SMTP for send-invoice and forgot-password
- Back up `invoicer.db` (or the `invoicer_data` Docker volume)

See [SECURITY.md](SECURITY.md) for more.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Sign out |
| `GET` | `/api/auth/me` | Current user |
| `POST` | `/api/auth/forgot-password` | Request reset email (SMTP) |
| `POST` | `/api/auth/reset-password` | Set new password |
| `GET/PUT` | `/api/profile` | Business settings |
| `GET/POST/PUT/DELETE` | `/api/clients` | Clients |
| `GET/POST/PUT/DELETE` | `/api/invoices` | Invoices & quotes |
| `POST` | `/api/invoices/{id}/duplicate` | Duplicate document |
| `POST` | `/api/invoices/{id}/send` | Email PDF (SMTP) |
| `GET` | `/api/invoices/{id}/pdf` | Download PDF |

## Project layout

```
invoicer/
├── backend/          # FastAPI + SQLite + ReportLab
├── frontend/         # Next.js app
├── scripts/
│   └── install.sh    # One-line Docker installer
├── docker-compose.yml
├── .env.example      # Docker Compose env template
└── .github/workflows/ci.yml
```

## Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** FastAPI, SQLAlchemy, SQLite, ReportLab
- **Auth:** HttpOnly cookie via Next.js route handlers; Bearer JWT also supported

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).

## Publish to GitHub (maintainers)

If you are setting up this repository for the first time:

### 1. Create the repository on GitHub

1. Go to [https://github.com/new](https://github.com/new)
2. **Repository name:** `invoicer` (or your choice)
3. **Public**
4. Do **not** add a README, license, or `.gitignore` (this repo already has them)
5. Click **Create repository**

### 2. Replace `YOUR_USER` in the installer

After you know your GitHub username, update the default clone URL in `scripts/install.sh`:

```bash
# Change YOUR_USER to your GitHub username
GITHUB_REPO="${INVOICER_GITHUB_REPO:-https://github.com/YOUR_USER/invoicer.git}"
```

Commit that change, or tell users to pass `INVOICER_GITHUB_REPO` when running the one-liner.

### 3. Push from your machine

From the project root on your computer:

```bash
git remote add origin https://github.com/YOUR_USER/invoicer.git
git branch -M main
git push -u origin main
git push origin --tags
```

Use SSH if you prefer:

```bash
git remote add origin git@github.com:YOUR_USER/invoicer.git
```

### 4. Polish the GitHub page (optional)

- **About** → Description: *Self-hosted invoices & quotes for freelancers*
- **Topics:** `invoicing`, `freelance`, `self-hosted`, `fastapi`, `nextjs`, `invoice-generator`
- **Releases** → Publish **v0.2.1** from the existing tag with short release notes
- Enable **Issues** if you want bug reports

### 5. Verify the one-liner

On a machine with Docker (can be a fresh VM):

```bash
INVOICER_GITHUB_REPO=https://github.com/YOUR_USER/invoicer.git \
  curl -fsSL https://raw.githubusercontent.com/YOUR_USER/invoicer/main/scripts/install.sh | bash
```

Then open `http://localhost:3000/signup`.