import re
from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.db import get_db
from app.deps import current_user, log
from app.models import AdminUser, FileAsset
from app.services import files as F

router = APIRouter()
media_router = APIRouter()


async def _read(file: UploadFile, limit: int) -> bytes:
    data = await file.read(limit + 1)  # never buffer more than limit+1 bytes
    if len(data) > limit:
        raise HTTPException(413, f"File too large (max {limit // (1024 * 1024)} MB)")
    if not data:
        raise HTTPException(422, "Empty file")
    return data


def _store(db: Session, kind: str, original: str, data: bytes, ext: str, ctype: str) -> FileAsset:
    key = F.new_key(ext)
    F.get_storage().save(key, data)
    a = FileAsset(id=key.split(".")[0], kind=kind, original_name=re.sub(r"[^\w.\- ]", "_", original or "file")[:120], stored_name=key, content_type=ctype, size=len(data))
    db.add(a); return a


def _url(a: FileAsset) -> str:
    return f"{get_settings().public_base_url.rstrip('/')}/media/{a.stored_name}"


@router.post("/admin/upload/image", status_code=201)
async def upload_image(file: UploadFile, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    data = await _read(file, F.limit_bytes("image"))
    try:
        out = F.clean_image(data)
    except F.FileRejected as e:
        raise HTTPException(415, str(e))
    a = _store(db, "image", file.filename, out, "webp", "image/webp")
    log(db, user, "upload", "Image", a.id); db.commit()
    return {"id": a.id, "url": _url(a)}


@router.post("/admin/upload/certificate", status_code=201)
async def upload_certificate(file: UploadFile, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    data = await _read(file, F.limit_bytes("pdf"))
    try:
        kind = F.sniff(data)
        out, ext, ctype = (F.clean_pdf(data), "pdf", "application/pdf") if kind == "pdf" else (F.clean_image(data), "webp", "image/webp")
    except F.FileRejected as e:
        raise HTTPException(415, str(e))
    a = _store(db, "certificate", file.filename, out, ext, ctype)
    log(db, user, "upload", "Certificate", a.id); db.commit()
    return {"id": a.id, "url": _url(a)}


def _active_resume(db: Session) -> FileAsset | None:
    return db.scalar(select(FileAsset).where(FileAsset.kind == "resume", FileAsset.is_active.is_(True)).order_by(FileAsset.created_at.desc()))


@router.post("/admin/resume", status_code=201)
async def upload_resume(file: UploadFile, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    data = await _read(file, F.limit_bytes("pdf"))
    try:
        F.clean_pdf(data)
    except F.FileRejected as e:
        raise HTTPException(415, str(e))
    old = _active_resume(db)
    a = _store(db, "resume", file.filename, data, "pdf", "application/pdf")
    if old:
        F.get_storage().delete(old.stored_name); db.delete(old)  # replace
    log(db, user, "upload", "Resume", a.id); db.commit()
    return {"id": a.id, "size": a.size}


@router.delete("/admin/resume", status_code=204)
def delete_resume(db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    old = _active_resume(db)
    if not old:
        raise HTTPException(404, "No resume uploaded")
    F.get_storage().delete(old.stored_name); db.delete(old); log(db, user, "delete", "Resume"); db.commit()


@router.get("/resume")
def download_resume(db: Session = Depends(get_db)):
    a = _active_resume(db)
    p = a and F.get_storage().path(a.stored_name)
    if not p:
        raise HTTPException(404, "Resume not available")
    return FileResponse(p, media_type="application/pdf", filename="Asif_Mostofa_Md_Nishat_CV.pdf", content_disposition_type="attachment")


@media_router.get("/media/{name}")
def media(name: str, db: Session = Depends(get_db)):
    a = db.scalar(select(FileAsset).where(FileAsset.stored_name == name, FileAsset.kind.in_(["image", "certificate"])))
    p = a and F.get_storage().path(name)
    if not p:
        raise HTTPException(404, "Not found")
    return FileResponse(p, media_type=a.content_type, headers={"Cache-Control": "public, max-age=86400", "Content-Security-Policy": "default-src 'none'"})
