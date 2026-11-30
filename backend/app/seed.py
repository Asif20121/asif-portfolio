"""Load the portfolio's real content (exported from the original frontend) into an empty database."""
import json
from datetime import date
from pathlib import Path
from sqlalchemy import select
from app.db import SessionLocal
from app.models import *  # noqa: F403


def run() -> str:
    data = json.loads((Path(__file__).parent / "seed_data.json").read_text(encoding="utf-8"))
    with SessionLocal() as db:
        if db.scalar(select(Profile).limit(1)):
            return "Database already has content — seed skipped."
        db.add(Profile(**data["profile"])); db.add(About(**data["about"]))
        db.add_all(SocialLink(**s) for s in data["social_links"])
        for c in data["skill_categories"]:
            cat = SkillCategory(name=c["name"], icon=c["icon"], position=c["position"])
            cat.skills = [Skill(name=n, position=i) for i, n in enumerate(c["skills"])]
            db.add(cat)
        for e in data["experience"]:
            e = {**e, "start_date": date.fromisoformat(e["start_date"]), "end_date": date.fromisoformat(e["end_date"]) if e["end_date"] else None}
            db.add(Experience(**e))
        db.add_all(Education(**e) for e in data["education"])
        db.add_all(Certification(**c) for c in data["certifications"])
        cats = {c["key"]: ProjectCategory(**c) for c in data["project_categories"]}
        db.add_all(cats.values())
        for p in data["projects"]:
            p = dict(p); keys, techs = p.pop("category_keys"), p.pop("technologies")
            proj = Project(**p, categories=[cats[k] for k in keys], technologies=[ProjectTechnology(name=n, position=i) for i, n in enumerate(techs)])
            db.add(proj)
        db.commit()
    return "Seeded profile, about, skills, experience, education, certifications and projects."
