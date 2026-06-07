import time
from collections import defaultdict
from threading import Lock

from fastapi import HTTPException, Request

_buckets: dict[str, list[float]] = defaultdict(list)
_lock = Lock()


def check_rate_limit(request: Request, key: str, max_calls: int, window_seconds: int) -> None:
    client = request.client.host if request.client else "unknown"
    bucket_key = f"{client}:{key}"
    now = time.monotonic()

    with _lock:
        hits = [t for t in _buckets[bucket_key] if now - t < window_seconds]
        if len(hits) >= max_calls:
            raise HTTPException(status_code=429, detail="Too many requests. Try again later.")
        hits.append(now)
        _buckets[bucket_key] = hits


def reset_rate_limits() -> None:
    with _lock:
        _buckets.clear()