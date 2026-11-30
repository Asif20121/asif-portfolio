from tests.conftest import project_payload


def test_skill_crud_and_public_visibility(client, admin):
    cat = client.post("/api/v1/skill-categories", headers=admin, json={"name": "Backend"}).json()
    s = client.post("/api/v1/skills", headers=admin, json={"name": "PHP", "category_id": cat["id"]}).json()
    assert [x["name"] for x in client.get("/api/v1/skills").json()] == ["PHP"]
    client.put(f"/api/v1/skills/{s['id']}", headers=admin, json={"name": "PHP", "category_id": cat["id"], "is_published": False})
    assert client.get("/api/v1/skills").json() == []                      # hidden publicly
    assert len(client.get("/api/v1/admin/skills", headers=admin).json()) == 1  # visible to admin
    assert client.delete(f"/api/v1/skills/{s['id']}", headers=admin).status_code == 204
    assert client.delete(f"/api/v1/skills/{s['id']}", headers=admin).status_code == 404


def test_project_publish_unpublish_flow(client, admin):
    p = client.post("/api/v1/projects", headers=admin, json=project_payload(is_published=False)).json()
    assert client.get("/api/v1/projects").json() == []
    assert client.get("/api/v1/projects/demo-project").status_code == 404
    client.put(f"/api/v1/projects/{p['id']}", headers=admin, json=project_payload(is_published=True, technologies=["Python", "FastAPI"]))
    pub = client.get("/api/v1/projects/demo-project").json()
    assert pub["technologies"] == ["Python", "FastAPI"]
    assert [x["slug"] for x in client.get("/api/v1/portfolio").json()["projects"]] == ["demo-project"]
    assert client.delete(f"/api/v1/projects/{p['id']}", headers=admin).status_code == 204
    assert client.get("/api/v1/projects/demo-project").status_code == 404


def test_project_validation_and_conflicts(client, admin):
    assert client.post("/api/v1/projects", headers=admin, json=project_payload(slug="Bad Slug!")).status_code == 422
    assert client.post("/api/v1/projects", headers=admin, json=project_payload(repo_url="javascript:alert(1)")).status_code == 422
    assert client.post("/api/v1/projects", headers=admin, json=project_payload(category_keys=["nope"])).status_code == 422
    assert client.post("/api/v1/projects", headers=admin, json=project_payload()).status_code == 201
    assert client.post("/api/v1/projects", headers=admin, json=project_payload()).status_code == 409


def test_error_shape_is_consistent(client, admin):
    r = client.post("/api/v1/experience", headers=admin, json={"title": "x"})
    body = r.json()
    assert r.status_code == 422 and body["error"]["code"] == "validation_error" and body["error"]["details"]
    assert client.get("/api/v1/projects/missing").json()["error"]["code"] == "http_404"


def test_experience_soft_delete_and_dates(client, admin):
    e = client.post("/api/v1/experience", headers=admin, json={"title": "Eng", "organization": "Co", "start_date": "2022-09-01", "is_current": True}).json()
    assert client.get("/api/v1/experience").json()[0]["start_date"] == "2022-09-01"
    client.delete(f"/api/v1/experience/{e['id']}", headers=admin)
    assert client.get("/api/v1/experience").json() == []


def test_profile_upsert_and_validation(client, admin):
    assert client.get("/api/v1/profile").status_code == 404
    r = client.put("/api/v1/profile", headers=admin, json={"full_name": "Asif", "email": "bad-email"})
    assert r.status_code == 422
    assert client.put("/api/v1/profile", headers=admin, json={"full_name": "Asif", "email": "a@example.com"}).status_code == 200
    assert client.get("/api/v1/profile").json()["full_name"] == "Asif"


def test_dashboard_stats_and_activity(client, admin):
    client.post("/api/v1/projects", headers=admin, json=project_payload())
    assert client.get("/api/v1/admin/dashboard/stats", headers=admin).json()["projects"] == 1
    assert client.get("/api/v1/admin/dashboard/recent-activity", headers=admin).json()[0]["entity"] == "Project"


def test_seed_loads_real_content_once(client):
    from app.seed import run
    assert "Seeded" in run() and "skipped" in run()
    b = client.get("/api/v1/portfolio").json()
    assert len(b["projects"]) == 8 and b["profile"]["full_name"] == "Asif Mostofa Md. Nishat" and len(b["skill_groups"]) == 8
    assert {e["title"] for e in b["experience"]} == {"Software Engineer", "Intern"}
    assert b["resume_url"] is None and client.get("/health").json() == {"status": "ok"}
