# Contributing

Thanks for helping improve Invoicer.

## Development setup

1. Fork and clone the repository.
2. Follow the [README](README.md) quick start for backend and frontend.
3. Set `JWT_SECRET` in `backend/.env` for local testing.

## Pull requests

- Keep changes focused — one feature or fix per PR.
- Run tests before submitting:
  - `cd backend && pytest`
  - `cd frontend && npm run build`
- Match existing code style and naming.

## Reporting bugs

Open a GitHub issue with steps to reproduce, expected vs actual behavior, and your environment (OS, Python/Node versions).