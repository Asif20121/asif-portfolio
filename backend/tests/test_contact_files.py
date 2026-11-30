from types import SimpleNamespace
from sqlalchemy import select
from app.db import SessionLocal
from app.models import ContactMessage
from tests.conftest import PDF, png_bytes

VALID = {"name": "Jane Doe", "email": "jane@example.com", "subject": "Hello", "message": "I would like to talk about a project."}


def test_contact_stored_even_without_smtp(client, admin):
    r = client.post("/api/v1/contact", json=VALID)
    assert r.status_code == 202
    items = client.get("/api/v1/admin/messages", headers=admin).json()["items"]
    assert len(items) == 1 and items[0]["email_status"] == "disabled" and items[0]["is_read"] is False


def test_contact_validation(client):
    assert client.post("/api/v1/contact", json={**VALID, "email": "nope"}).status_code == 422
    assert client.post("/api/v1/contact", json={**VALID, "message": "short"}).status_code == 422
    assert client.post("/api/v1/contact", json={**VALID, "name": ""}).status_code == 422


def test_honeypot_not_stored(client):
    assert client.post("/api/v1/contact", json={**VALID, "website": "http://spam"}).status_code == 202
    with SessionLocal() as db:
        assert db.scalar(select(ContactMessage)) is None


def test_contact_rate_limited(client):
    codes = [client.post("/api/v1/contact", json=VALID).status_code for _ in range(7)]
    assert codes[:5] == [202] * 5 and codes[5:] == [429, 429]


def test_message_kept_when_email_delivery_fails(client, admin, monkeypatch):
    cfg = SimpleNamespace(smtp_host="smtp.invalid", smtp_port=587, smtp_user="", smtp_password="", smtp_from="me@example.com", notify_email="me@example.com", send_acknowledgement=False)
    monkeypatch.setattr("app.services.mailer.get_settings", lambda: cfg)
    monkeypatch.setattr("app.services.mailer._send", lambda m: (_ for _ in ()).throw(ConnectionError("smtp down")))
    assert client.post("/api/v1/contact", json=VALID).status_code == 202
    m = client.get("/api/v1/admin/messages", headers=admin).json()["items"][0]
    assert m["email_status"] == "failed" and m["message"] == VALID["message"]


def test_message_management(client, admin):
    client.post("/api/v1/contact", json=VALID); client.post("/api/v1/contact", json={**VALID, "name": "Bob Smith", "message": "Another long enough message"})
    assert client.get("/api/v1/admin/messages?q=bob", headers=admin).json()["total"] == 1
    mid = client.get("/api/v1/admin/messages", headers=admin).json()["items"][0]["id"]
    assert client.patch(f"/api/v1/admin/messages/{mid}", headers=admin, json={"is_read": True}).json()["is_read"] is True
    assert client.get("/api/v1/admin/messages?is_read=false", headers=admin).json()["total"] == 1
    assert client.delete(f"/api/v1/admin/messages/{mid}", headers=admin).status_code == 204
    assert client.get(f"/api/v1/admin/messages/{mid}", headers=admin).status_code == 404


def up(client, headers, path, data, name="f.bin"):
    return client.post(path, headers=headers, files={"file": (name, data, "application/octet-stream")})


def test_resume_upload_replace_download(client, admin):
    assert client.get("/api/v1/resume").status_code == 404
    assert up(client, admin, "/api/v1/admin/resume", PDF, "cv.pdf").status_code == 201
    assert up(client, admin, "/api/v1/admin/resume", PDF + b"\n", "cv2.pdf").status_code == 201
    r = client.get("/api/v1/resume")
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf" and "attachment" in r.headers["content-disposition"]
    assert client.get("/api/v1/portfolio").json()["resume_url"] == "/api/v1/resume"
    assert client.delete("/api/v1/admin/resume", headers=admin).status_code == 204
    assert client.get("/api/v1/resume").status_code == 404


def test_upload_rejects_disguised_and_dangerous_files(client, admin):
    assert up(client, admin, "/api/v1/admin/resume", b"just text, not a pdf", "cv.pdf").status_code == 415   # trusts content, not name
    assert up(client, admin, "/api/v1/admin/upload/image", b"<?php echo 1;", "x.png").status_code == 415
    assert up(client, admin, "/api/v1/admin/upload/image", b"\x89PNG\r\n\x1a\nbroken", "x.png").status_code == 415
    assert up(client, admin, "/api/v1/admin/resume", b"%PDF-1.4 /JavaScript (app.alert(1)) %%EOF", "x.pdf").status_code == 415
    assert up(client, admin, "/api/v1/admin/resume", b"", "e.pdf").status_code == 422


def test_upload_size_limit(client, admin, monkeypatch):
    monkeypatch.setattr("app.services.files.limit_bytes", lambda kind: 100)
    assert up(client, admin, "/api/v1/admin/resume", PDF + b"x" * 500, "big.pdf").status_code == 413


def test_image_upload_is_reencoded_and_served_safely(client, admin):
    r = up(client, admin, "/api/v1/admin/upload/image", png_bytes(), "photo.png")
    assert r.status_code == 201
    url = r.json()["url"].replace("http://localhost:8000", "")
    m = client.get(url)
    assert m.status_code == 200 and m.headers["content-type"] == "image/webp" and m.headers["x-content-type-options"] == "nosniff"
    assert m.content[:4] == b"RIFF"  # re-encoded, original bytes not stored


def test_upload_requires_auth_and_media_traversal_blocked(client):
    assert up(client, {}, "/api/v1/admin/upload/image", png_bytes(), "a.png").status_code == 401
    for bad in ("/media/..%2f..%2fetc%2fpasswd", "/media/nothing.webp", "/media/%2e%2e%2fsecret.pdf"):
        assert client.get(bad).status_code == 404


def test_project_with_uploaded_image(client, admin):
    img = up(client, admin, "/api/v1/admin/upload/image", png_bytes(), "a.png").json()
    p = client.post("/api/v1/projects", headers=admin, json={"slug": "with-img", "title": "T", "is_published": True, "image_ids": [img["id"]]}).json()
    assert p["images"] == [img["url"]]
    assert client.post("/api/v1/projects", headers=admin, json={"slug": "bad-img", "title": "T", "image_ids": ["deadbeef"]}).status_code == 422
