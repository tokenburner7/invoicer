# Changelog

All notable changes to this project are documented here.

## [0.2.1] — 2026-06-08

### Added
- `CHANGELOG.md`, `SECURITY.md`, `CONTRIBUTING.md`
- Backend dev dependencies (`requirements-dev.txt`), `.dockerignore` files
- CI: frontend lint, Docker Compose build job
- Input sanitization for PDF filenames and email subjects
- Auth rate limiting on register, login, forgot/reset password
- Frontend: confirm password on signup, login `?next=` redirect, stale PDF fetch cancellation

### Changed
- Production mode disables OpenAPI docs; generic error messages for send failures
- Stricter schema validation (line items ≥ 0, tax 0–100, email/password bounds)
- `docker-compose.yml` requires `JWT_SECRET`; install script waits for frontend health
- README: tests use `requirements-dev.txt` + lint; Docker volume naming note

### Fixed
- Onboarding banner hydration, invoice status sync after send, password-reset rollback
- Client due-date validation, settings tax rate empty → 0, delete-dialog double-submit guard
- Test suite: rate-limit bucket reset between tests
- Production-safe forgot-password errors; version strings aligned to 0.2.1
- Install script `.env` includes `COOKIE_SAMESITE`; Next.js turbopack root warning

## [0.2.0] — 2026

### Added
- SMTP invoice email and password reset
- Duplicate invoice
- Dismissible onboarding banner
- Docker one-line install script (`scripts/install.sh`)
- UX pass: grouped lists, monochrome badges, unified form controls

### Changed
- Removed pricing page and freemium usage limits
- HttpOnly cookie auth via Next.js route handlers
- Money stored as cents in backend

### Security
- Production JWT secret validation
- Auth rate limiting
- Input validation for line items, tax rate, client email

## [0.1.0] — 2026

Initial FOSS release: clients, invoices, quotes, PDF export, JWT auth.