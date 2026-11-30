"""Generic CRUD wiring: public GET returns published rows; writes need an authenticated admin/editor."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db import get_db
from app.deps import current_user, log
from app.models import AdminUser, now


def _live(M, q, published_only):
    if hasattr(M, "deleted_at"):
        q = q.where(M.deleted_at.is_(None))
    if published_only and hasattr(M, "is_published"):
        q = q.where(M.is_published.is_(True))
    if hasattr(M, "position"):
        q = q.order_by(M.position, M.id)
    return q


def register(public: APIRouter, admin: APIRouter, path: str, M, In, Out, label: str, public_list=True):
    if public_list:
        @public.get(f"/{path}", response_model=list[Out], name=f"list_{path}")
        def list_public(db: Session = Depends(get_db)):
            return db.scalars(_live(M, select(M), True)).all()

    @admin.get(f"/admin/{path}", response_model=list[Out], name=f"admin_list_{path}")
    def list_admin(db: Session = Depends(get_db), _: AdminUser = Depends(current_user)):
        return db.scalars(_live(M, select(M), False)).all()

    @public.post(f"/{path}", response_model=Out, status_code=201, name=f"create_{path}")
    def create(body: In, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
        obj = M(**body.model_dump())
        db.add(obj); db.flush(); log(db, user, "create", label, obj.id); db.commit(); return obj

    def _get(db, id):
        obj = db.get(M, id)
        if not obj or getattr(obj, "deleted_at", None):
            raise HTTPException(404, f"{label} not found")
        return obj

    @public.put(f"/{path}/{{id}}", response_model=Out, name=f"update_{path}")
    def update(id: int, body: In, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
        obj = _get(db, id)
        for k, v in body.model_dump().items():
            setattr(obj, k, v)
        log(db, user, "update", label, id); db.commit(); return obj

    @public.delete(f"/{path}/{{id}}", status_code=204, name=f"delete_{path}")
    def delete(id: int, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
        obj = _get(db, id)
        if hasattr(obj, "deleted_at"):
            obj.deleted_at = now()
        else:
            db.delete(obj)
        log(db, user, "delete", label, id); db.commit()
