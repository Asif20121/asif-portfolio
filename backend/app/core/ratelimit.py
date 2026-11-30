import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request
from app.core.config import get_settings


def client_ip(request: Request) -> str:
    if get_settings().trust_proxy:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class RateLimiter:
    """Sliding-window limiter, in-memory (per process). Use Redis for multi-instance deployments."""

    def __init__(self, limit_attr: str, window_attr: str):
        self.hits: dict[str, deque] = defaultdict(deque)
        self.limit_attr, self.window_attr = limit_attr, window_attr

    def __call__(self, request: Request):
        s = get_settings()
        limit, window = getattr(s, self.limit_attr), getattr(s, self.window_attr)
        q, t = self.hits[client_ip(request)], time.monotonic()
        while q and q[0] < t - window:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(429, "Too many requests. Please try again later.")
        q.append(t)

    def reset(self):
        self.hits.clear()


contact_limiter = RateLimiter("contact_rate_limit", "contact_rate_window")
