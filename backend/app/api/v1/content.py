import hashlib
from datetime import date, datetime, time, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.api.v1 import crud
from app.core.config import get_settings
from app.core.ratelimit import client_ip, contact_limiter
from app.db import get_db
from app.deps import current_user, log, require_admin
from app.models import *  # noqa: F403
from app.schemas import *  # noqa: F403
from app.services.mailer import deliver_contact

router = APIRouter()
SETTING_DEFAULTS = SettingsIn().model_dump()

# ---------- generic CRUD resources
for path, M, In, Out, label in [
    ("skill-categories", SkillCategory, CategoryIn, CategoryOut, "Skill category"),
    ("skills", Skill, SkillIn, SkillOut, "Skill"),
    ("experience", Experience, ExperienceIn, ExperienceOut, "Experience"),
    ("education", Education, EducationIn, EducationOut, "Education"),
    ("certifications", Certification, CertificationIn, CertificationOut, "Certification"),
    ("testimonials", Testimonial, TestimonialIn, TestimonialOut, "Testimonial"),
    ("achievements", Achievement, AchievementIn, AchievementOut, "Achievement"),
    ("social-links", SocialLink, SocialIn, SocialOut, "Social link"),
]:
    crud.register(router, router, path, M, In, Out, label)


# ---------- singleton content (profile, about)
def _singleton(path, M, In, Out, label):
    @router.get(f"/{path}", response_model=Out, name=f"get_{path}")
    def get_one(db: Session = Depends(get_db)):
        row = db.scalar(select(M).limit(1))
        if not row:
            raise HTTPException(404, f"{label} not set up yet")
        return row

    @router.put(f"/{path}", response_model=Out, name=f"put_{path}")
    def put_one(body: In, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
        row = db.scalar(select(M).limit(1)) or M()
        for k, v in body.model_dump().items():
            setattr(row, k, v)
        db.add(row); db.flush(); log(db, user, "update", label, row.id); db.commit(); return row


_singleton("profile", Profile, ProfileIn, ProfileOut, "Profile")
_singleton("about", About, AboutIn, AboutOut, "About")


# ---------- projects
def _img_urls(db: Session, ids: list[str]) -> dict[str, str]:
    if not ids:
        return {}
    base = get_settings().public_base_url.rstrip("/")
    rows = db.scalars(select(FileAsset).where(FileAsset.id.in_(ids))).all()
    return {r.id: f"{base}/media/{r.stored_name}" for r in rows}


def project_out(db: Session, p: Project) -> ProjectOut:
    ids = [i.file_id for i in p.images]
    urls = _img_urls(db, ids)
    return ProjectOut(**{c: getattr(p, c) for c in ProjectOut.model_fields if hasattr(p, c) and c not in ("categories", "technologies", "images")},
                      categories=[c.key for c in p.categories], technologies=[t.name for t in p.technologies],
                      images=[urls[i] for i in ids if i in urls], image_ids=ids)


def _apply(db: Session, p: Project, b: ProjectIn):
    skip = {"category_keys", "technologies", "image_ids"}
    for k, v in b.model_dump().items():
        if k not in skip:
            setattr(p, k, v)
    cats = db.scalars(select(ProjectCategory).where(ProjectCategory.key.in_(b.category_keys))).all() if b.category_keys else []
    if len(cats) != len(set(b.category_keys)):
        raise HTTPException(422, "Unknown project category key")
    p.categories = cats
    p.technologies = [ProjectTechnology(name=n, position=i) for i, n in enumerate(b.technologies)]
    files = {f.id for f in db.scalars(select(FileAsset).where(FileAsset.id.in_(b.image_ids), FileAsset.kind == "image"))} if b.image_ids else set()
    if set(b.image_ids) - files:
        raise HTTPException(422, "Unknown image id")
    p.images = [ProjectImage(file_id=i, position=n) for n, i in enumerate(b.image_ids)]


def _project_query(published_only: bool, q=None, category=None, featured=None):
    stmt = select(Project)
    if published_only:
        stmt = stmt.where(Project.is_published.is_(True))
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(Project.title).like(like), func.lower(Project.short).like(like)))
    if category:
        stmt = stmt.join(Project.categories).where(ProjectCategory.key == category)
    if featured is not None:
        stmt = stmt.where(Project.is_featured.is_(featured))
    return stmt


SORTS = {"position": (Project.position, Project.id), "newest": (Project.created_at.desc(),), "title": (Project.title,)}


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), category: str | None = None, featured: bool | None = None, q: str | None = Query(None, max_length=80),
                  sort: str = Query("position", pattern="^(position|newest|title)$"), page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=100)):
    stmt = _project_query(True, q, category, featured).order_by(*SORTS[sort]).offset((page - 1) * page_size).limit(page_size)
    return [project_out(db, p) for p in db.scalars(stmt).unique().all()]


@router.get("/projects/{slug}", response_model=ProjectOut)
def get_project(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Project).where(Project.slug == slug, Project.is_published.is_(True)))
    if not p:
        raise HTTPException(404, "Project not found")
    return project_out(db, p)


@router.get("/admin/projects")
def admin_projects(db: Session = Depends(get_db), _: AdminUser = Depends(current_user), q: str | None = Query(None, max_length=80),
                   page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), sort: str = Query("position", pattern="^(position|newest|title)$")):
    stmt = _project_query(False, q)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(*SORTS[sort]).offset((page - 1) * page_size).limit(page_size)).unique().all()
    return {"items": [project_out(db, p) for p in rows], "total": total, "page": page, "page_size": page_size}


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(body: ProjectIn, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    p = Project(); _apply(db, p, body); db.add(p)
    try:
        db.flush()
    except IntegrityError:
        db.rollback(); raise HTTPException(409, "A project with this slug already exists")
    log(db, user, "create", "Project", p.id, p.title); db.commit(); return project_out(db, p)


@router.put("/projects/{id}", response_model=ProjectOut)
def update_project(id: int, body: ProjectIn, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    p = db.get(Project, id)
    if not p:
        raise HTTPException(404, "Project not found")
    _apply(db, p, body)
    try:
        db.flush()
    except IntegrityError:
        db.rollback(); raise HTTPException(409, "A project with this slug already exists")
    log(db, user, "update", "Project", id, p.title); db.commit(); return project_out(db, p)


@router.delete("/projects/{id}", status_code=204)
def delete_project(id: int, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    p = db.get(Project, id)
    if not p:
        raise HTTPException(404, "Project not found")
    log(db, user, "delete", "Project", id, p.title); db.delete(p); db.commit()


@router.get("/project-categories")
def project_categories(db: Session = Depends(get_db)):
    return [{"key": c.key, "label": c.label} for c in db.scalars(select(ProjectCategory).order_by(ProjectCategory.position))]


# ---------- contact & messages
@router.post("/contact", status_code=202, dependencies=[Depends(contact_limiter)])
def contact(body: ContactIn, bg: BackgroundTasks, request: Request, db: Session = Depends(get_db)):
    if body.website:  # honeypot: pretend success, store nothing
        return {"status": "received"}
    m = ContactMessage(name=body.name, email=body.email, subject=body.subject, message=body.message,
                       ip_hash=hashlib.sha256(client_ip(request).encode()).hexdigest())
    db.add(m); db.commit()
    bg.add_task(deliver_contact, m.id)
    return {"status": "received", "id": m.id}


@router.get("/admin/messages")
def list_messages(db: Session = Depends(get_db), _: AdminUser = Depends(current_user), q: str | None = Query(None, max_length=80), is_read: bool | None = None,
                  date_from: date | None = None, date_to: date | None = None, sort: str = Query("newest", pattern="^(newest|oldest)$"),
                  page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    stmt = select(ContactMessage).where(ContactMessage.deleted_at.is_(None))
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(ContactMessage.name).like(like), func.lower(ContactMessage.email).like(like), func.lower(ContactMessage.message).like(like), func.lower(ContactMessage.subject).like(like)))
    if is_read is not None:
        stmt = stmt.where(ContactMessage.is_read.is_(is_read))
    if date_from:
        stmt = stmt.where(ContactMessage.created_at >= datetime.combine(date_from, time.min, timezone.utc))
    if date_to:
        stmt = stmt.where(ContactMessage.created_at <= datetime.combine(date_to, time.max, timezone.utc))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    order = ContactMessage.created_at.desc() if sort == "newest" else ContactMessage.created_at
    rows = db.scalars(stmt.order_by(order).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [MessageOut.model_validate(r) for r in rows], "total": total, "page": page, "page_size": page_size}


def _msg(db, id):
    m = db.get(ContactMessage, id)
    if not m or m.deleted_at:
        raise HTTPException(404, "Message not found")
    return m


@router.get("/admin/messages/{id}", response_model=MessageOut)
def get_message(id: int, db: Session = Depends(get_db), _: AdminUser = Depends(current_user)):
    return _msg(db, id)


@router.patch("/admin/messages/{id}", response_model=MessageOut)
def patch_message(id: int, body: MessagePatch, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    m = _msg(db, id); m.is_read = body.is_read; db.commit(); return m


@router.delete("/admin/messages/{id}", status_code=204)
def delete_message(id: int, db: Session = Depends(get_db), user: AdminUser = Depends(current_user)):
    m = _msg(db, id); m.deleted_at = now(); log(db, user, "delete", "Message", id); db.commit()


# ---------- dashboard & settings
@router.get("/admin/dashboard/stats")
def stats(db: Session = Depends(get_db), _: AdminUser = Depends(current_user)):
    n = lambda M, *w: db.scalar(select(func.count()).select_from(M).where(*w))
    live = lambda M: M.deleted_at.is_(None)
    return {"projects": n(Project), "published_projects": n(Project, Project.is_published.is_(True)), "skills": n(Skill, live(Skill)),
            "experience": n(Experience, live(Experience)), "education": n(Education, live(Education)),
            "messages": n(ContactMessage, live(ContactMessage)), "unread_messages": n(ContactMessage, live(ContactMessage), ContactMessage.is_read.is_(False))}


@router.get("/admin/dashboard/recent-activity")
def recent_activity(db: Session = Depends(get_db), _: AdminUser = Depends(current_user), limit: int = Query(10, ge=1, le=50)):
    rows = db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit)).all()
    return [{"id": r.id, "action": r.action, "entity": r.entity, "entity_id": r.entity_id, "detail": r.detail, "created_at": r.created_at} for r in rows]


def read_settings(db: Session) -> dict:
    out = dict(SETTING_DEFAULTS)
    out.update({r.key: r.value for r in db.scalars(select(SiteSetting))})
    return out


@router.get("/settings")
def get_site_settings(db: Session = Depends(get_db)):
    return read_settings(db)


@router.put("/admin/settings")
def put_settings(body: SettingsIn, db: Session = Depends(get_db), user: AdminUser = Depends(require_admin)):
    for k, v in body.model_dump().items():
        row = db.get(SiteSetting, k)
        db.add(row) if row else db.add(SiteSetting(key=k, value=v))
        if row:
            row.value = v
    log(db, user, "update", "Settings"); db.commit(); return read_settings(db)
