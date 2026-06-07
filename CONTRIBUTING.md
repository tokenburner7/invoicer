# Contributing

Thanks for helping improve Invoicer.

## Development setup

1. Fork and clone the repository.
2. Follow the root [README](README.md) **Local development** section.
3. Set `JWT_SECRET` in `backend/.env` for local testing.

## Pull requests

- Keep changes focused — one feature or fix per PR.
- Run checks before submitting:

```bash
cd backend && pip install -r requirements-dev.txt && pytest
cd frontend && npm ci && npm run lint && npm run build
```

- Match existing code style and naming.

## Reporting bugs

Open a GitHub issue with steps to reproduce, expected vs actual behavior, and your environment (OS, Python/Node versions, Docker or local dev).