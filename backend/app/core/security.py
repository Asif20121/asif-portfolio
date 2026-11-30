import hashlib
import secrets
from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from app.core.config import get_settings

_ph = PasswordHasher()
ALGO = "HS256"


def hash_password(p: str) -> str:
    return _ph.hash(p)


def verify_password(p: str, h: str) -> bool:
    try:
        return _ph.verify(h, p)
    except (VerifyMismatchError, InvalidHashError):
        return False


def validate_password_strength(p: str) -> None:
    if len(p) < 12 or p.lower() == p or p.upper() == p or not any(c.isdigit() for c in p):
        raise ValueError("Password must be at least 12 characters with upper-case, lower-case and a digit.")


def create_access_token(user_id: int, role: str) -> str:
    s = get_settings()
    exp = datetime.now(timezone.utc) + timedelta(minutes=s.access_token_minutes)
    return jwt.encode({"sub": str(user_id), "role": role, "type": "access", "exp": exp}, s.secret_key, algorithm=ALGO)


def decode_access_token(token: str) -> dict:
    d = jwt.decode(token, get_settings().secret_key, algorithms=[ALGO])
    if d.get("type") != "access":
        raise jwt.InvalidTokenError("wrong token type")
    return d


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def new_refresh_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(48)
    return raw, hash_token(raw)
