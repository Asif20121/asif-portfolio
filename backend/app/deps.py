import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.core.security import decode_access_token
from app.db import get_db
from app.models import ActivityLog, AdminUser

bearer = HTTPBearer(auto_error=False)


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> AdminUser:
    if not creds:
        raise HTTPException(401, "Not authenticated", headers={"WWW-Authenticate": "Bearer"})
    try:
        data = decode_access_token(creds.credentials)
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token", headers={"WWW-Authenticate": "Bearer"})
    user = db.get(AdminUser, int(data["sub"]))
    if not user or not user.is_active or user.deleted_at:
        raise HTTPException(401, "Account unavailable")
    return user


def require_admin(user: AdminUser = Depends(current_user)) -> AdminUser:
    if user.role != "admin":
        raise HTTPException(403, "Administrator role required")
    return user


def log(db: Session, user: AdminUser | None, action: str, entity: str, entity_id="", detail=""):
    db.add(ActivityLog(user_id=user.id if user else None, action=action, entity=entity, entity_id=str(entity_id), detail=detail[:300]))
