from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.v1.content import project_out, read_settings
from app.api.v1.uploads import _active_resume
from app.db import get_db
from app.models import *  # noqa: F403
from app.schemas import *  # noqa: F403

router = APIRouter()


def _live(db, M):
    q = select(M)
    if hasattr(M, "deleted_at"): q = q.where(M.deleted_at.is_(None))
    if hasattr(M, "is_published"): q = q.where(M.is_published.is_(True))
    return db.scalars(q.order_by(M.position, M.id)).all()


@router.get("/portfolio")
def portfolio(db: Session = Depends(get_db)):
    """One-request bundle of everything public, so the site needs a single call on load."""
    one = lambda M, Out: (Out.model_validate(r) if (r := db.scalar(select(M).limit(1))) else None)
    groups = []
    for c in db.scalars(select(SkillCategory).where(SkillCategory.deleted_at.is_(None)).order_by(SkillCategory.position, SkillCategory.id)):
        items = [s.name for s in sorted(c.skills, key=lambda s: (s.position, s.id)) if s.is_published and not s.deleted_at]
        if items:
            groups.append({"id": c.id, "cat": c.name, "icon": c.icon, "items": items})
    pubs = db.scalars(select(Project).where(Project.is_published.is_(True)).order_by(Project.position, Project.id)).unique().all()
    dump = lambda Out, rows: [Out.model_validate(r).model_dump(mode="json") for r in rows]
    return {
        "profile": (p.model_dump(mode="json") if (p := one(Profile, ProfileOut)) else None),
        "about": (a.model_dump(mode="json") if (a := one(About, AboutOut)) else None),
        "social_links": dump(SocialOut, _live(db, SocialLink)),
        "skill_groups": groups,
        "experience": dump(ExperienceOut, _live(db, Experience)),
        "education": dump(EducationOut, _live(db, Education)),
        "certifications": dump(CertificationOut, _live(db, Certification)),
        "testimonials": dump(TestimonialOut, _live(db, Testimonial)),
        "achievements": dump(AchievementOut, _live(db, Achievement)),
        "project_categories": [{"key": c.key, "label": c.label} for c in db.scalars(select(ProjectCategory).order_by(ProjectCategory.position))],
        "projects": [project_out(db, p).model_dump(mode="json") for p in pubs],
        "settings": read_settings(db),
        "resume_url": "/api/v1/resume" if _active_resume(db) else None,
    }
