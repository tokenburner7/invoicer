# Invoicer frontend

Next.js app for [Invoicer](../README.md). See the root README for install and configuration.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Requires the backend at `http://127.0.0.1:8000`.

## Environment

| Variable | Description |
|----------|-------------|
| `API_URL` | Server-side backend URL for auth routes and API rewrites |
| `JWT_EXPIRE_MINUTES` | HttpOnly cookie max-age (keep in sync with backend) |
| `COOKIE_SECURE` | `true` behind HTTPS |

**Docker:** `API_URL` for `/api/*` rewrites is set at **image build time** via the `API_URL` build arg in `Dockerfile`. Rebuild after changing it.

## Architecture

- `src/app/api/auth/*` — login, register, logout set HttpOnly `invoicer_token`
- All other `/api/*` requests rewrite to the FastAPI backend (`next.config.ts`)
- Protected pages use middleware cookie check; API calls use `credentials: "include"`

## Scripts

```bash
npm run dev      # development server
npm run build    # production build
npm run lint     # ESLint
npm run start    # run production build
```