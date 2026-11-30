import io
import os
import tempfile
from pathlib import Path

_tmp = tempfile.mkdtemp(prefix="portfolio-test-")
os.environ.setdefault("SECRET_KEY", "test-secret-key-" + "x" * 32)
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{_tmp}/test.db"
os.environ["UPLOAD_DIR"] = str(Path(_tmp) / "uploads")
os.environ["CONTACT_RATE_LIMIT"] = "5"

import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.core.ratelimit import contact_limiter  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import AdminUser, Base  # noqa: E402

PASSWORD = "Str0ngPassword!23"


@pytest.fixture(scope="session", autouse=True)
def migrated():
    cfg = Config(str(Path(__file__).parent.parent / "alembic.ini"))
    cfg.set_main_option("script_location", str(Path(__file__).parent.parent / "migrations"))
    command.upgrade(cfg, "head")  # tests run against the real migrations, not create_all


@pytest.fixture(autouse=True)
def clean():
    contact_limiter.reset()
    with engine.begin() as c:
        if engine.dialect.name == "postgresql":
            names = ", ".join(f'"{t.name}"' for t in Base.metadata.sorted_tables)
            c.execute(text(f"TRUNCATE {names} RESTART IDENTITY CASCADE"))
        else:
            for t in reversed(Base.metadata.sorted_tables):
                c.execute(t.delete())
    yield


@pytest.fixture
def client():
    return TestClient(app)


def make_user(email="admin@example.com", role="admin"):
    with SessionLocal() as db:
        db.add(AdminUser(email=email, full_name="Test", password_hash=hash_password(PASSWORD), role=role)); db.commit()


def login(client, email="admin@example.com"):
    r = client.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture
def admin(client):
    make_user()
    return {"Authorization": f"Bearer {login(client)['access_token']}"}


@pytest.fixture
def editor(client):
    make_user("editor@example.com", "editor")
    return {"Authorization": f"Bearer {login(client, 'editor@example.com')['access_token']}"}


def png_bytes(size=(40, 30)):
    b = io.BytesIO(); Image.new("RGB", size, (200, 30, 30)).save(b, "PNG"); return b.getvalue()


PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


def project_payload(**kw):
    base = {"slug": "demo-project", "title": "Demo Project", "short": "Short", "is_published": True, "technologies": ["Python"], "category_keys": []}
    return {**base, **kw}
