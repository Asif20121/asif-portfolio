from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, hash_token, new_refresh_token, validate_password_strength, verify_password
from app.db import get_db
from app.deps import current_user, log
from app.models import AdminUser, RefreshToken, aware, now
from app.schemas import LoginIn, PasswordChangeIn, RefreshIn, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])
_DUMMY = hash_password("not-a-real-password-for-timing")


def _issue(db: Session, user: AdminUser) -> TokenOut:
    s = get_settings()
    raw, hashed = new_refresh_token()
    db.add(RefreshToken(user_id=user.id, token_hash=hashed, expires_at=now() + timedelta(days=s.refresh_token_days)))
    db.commit()
    return TokenOut(access_token=create_access_token(user.id, user.role), refresh_token=raw)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    s = get_settings()
    user = db.scalar(select(AdminUser).where(AdminUser.email == body.email.lower(), AdminUser.deleted_at.is_(None)))
    if user and user.locked_until and aware(user.locked_until) > now():
        raise HTTPException(429, "Account temporarily locked. Try again later.")
    ok = verify_password(body.password, user.password_hash if user else _DUMMY)  # constant-ish time
    if not (user and ok and user.is_active):
        if user:
            user.failed_attempts += 1
            if user.failed_attempts >= s.max_login_attempts:
                user.locked_until = now() + timedelta(minutes=s.lockout_minutes); user.failed_attempts = 0
            db.commit()
        raise HTTPException(401, "Invalid email or password")
    user.failed_attempts, user.locked_until, user.last_login = 0, None, now()
    log(db, user, "login", "auth", user.id)
    return _issue(db, user)


@router.post("/refresh", response_model=TokenOut)
def refresh(body: RefreshIn, db: Session = Depends(get_db)):
    rt = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(body.refresh_token)))
    if not rt or rt.revoked or aware(rt.expires_at) < now():
        raise HTTPException(401, "Invalid refresh token")
    user = db.get(AdminUser, rt.user_id)
    if not user or not user.is_active or user.deleted_at:
        raise HTTPException(401, "Account unavailable")
    rt.revoked = True  # rotation: each refresh token is single-use
    return _issue(db, user)


@router.post("/logout", status_code=204)
def logout(body: RefreshIn, db: Session = Depends(get_db)):
    db.execute(update(RefreshToken).where(RefreshToken.token_hash == hash_token(body.refresh_token)).values(revoked=True))
    db.commit()


@router.get("/me", response_model=UserOut)
def me(user: AdminUser = Depends(current_user)):
    return user


@router.post("/change-password", status_code=204)
def change_password(body: PasswordChangeIn, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect")
    try:
        validate_password_strength(body.new_password)
    except ValueError as e:
        raise HTTPException(422, str(e))
    user.password_hash = hash_password(body.new_password)
    db.execute(update(RefreshToken).where(RefreshToken.user_id == user.id).values(revoked=True))  # sign out other sessions
    log(db, user, "change-password", "auth", user.id); db.commit()
