from datetime import datetime, timedelta, timezone
import jwt
import pytest
from tests.conftest import PASSWORD, login, make_user


def test_login_success_and_me(client):
    make_user()
    t = login(client)
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {t['access_token']}"})
    assert r.status_code == 200 and r.json()["email"] == "admin@example.com" and "password" not in r.text


def test_wrong_password_is_generic(client):
    make_user()
    a = client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": "nope"})
    b = client.post("/api/v1/auth/login", json={"email": "ghost@example.com", "password": "nope"})
    assert a.status_code == b.status_code == 401 and a.json() == b.json()  # no user enumeration


def test_lockout_after_repeated_failures(client):
    make_user()
    for _ in range(5):
        client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": "bad"})
    r = client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": PASSWORD})
    assert r.status_code == 429  # locked even with the right password


def test_refresh_rotates_and_old_token_dies(client):
    make_user(); t = login(client)
    r = client.post("/api/v1/auth/refresh", json={"refresh_token": t["refresh_token"]})
    assert r.status_code == 200 and r.json()["refresh_token"] != t["refresh_token"]
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": t["refresh_token"]}).status_code == 401


def test_logout_revokes_refresh(client):
    make_user(); t = login(client)
    assert client.post("/api/v1/auth/logout", json={"refresh_token": t["refresh_token"]}).status_code == 204
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": t["refresh_token"]}).status_code == 401


def test_change_password_rules(client, admin):
    r = client.post("/api/v1/auth/change-password", headers=admin, json={"current_password": "wrong", "new_password": "NewStrongPass123"})
    assert r.status_code == 400
    r = client.post("/api/v1/auth/change-password", headers=admin, json={"current_password": PASSWORD, "new_password": "alllowercase123"})
    assert r.status_code == 422
    r = client.post("/api/v1/auth/change-password", headers=admin, json={"current_password": PASSWORD, "new_password": "NewStrongPass123"})
    assert r.status_code == 204
    assert client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": "NewStrongPass123"}).status_code == 200


def test_forged_and_expired_tokens_rejected(client):
    make_user()
    forged = jwt.encode({"sub": "1", "role": "admin", "type": "access", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, "wrong-key" * 5, algorithm="HS256")
    expired = jwt.encode({"sub": "1", "role": "admin", "type": "access", "exp": datetime.now(timezone.utc) - timedelta(hours=1)}, "test-secret-key-" + "x" * 32, algorithm="HS256")
    for tok in (forged, expired, "garbage"):
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {tok}"}).status_code == 401


ADMIN_ROUTES = [("GET", "/api/v1/admin/dashboard/stats"), ("GET", "/api/v1/admin/messages"), ("GET", "/api/v1/admin/projects"), ("POST", "/api/v1/projects"),
                ("POST", "/api/v1/skills"), ("PUT", "/api/v1/profile"), ("PUT", "/api/v1/admin/settings"), ("POST", "/api/v1/admin/resume"), ("DELETE", "/api/v1/projects/1")]


@pytest.mark.parametrize("method,path", ADMIN_ROUTES)
def test_admin_routes_require_auth(client, method, path):
    assert client.request(method, path, json={}).status_code == 401


def test_editor_cannot_change_settings_but_admin_can(client, admin, editor):
    body = {"seo_title": "T", "meta_description": "D"}
    assert client.put("/api/v1/admin/settings", headers=editor, json=body).status_code == 403
    assert client.put("/api/v1/admin/settings", headers=admin, json=body).status_code == 200
