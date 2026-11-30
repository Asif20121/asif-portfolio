"""End-to-end smoke test: public site <- API, admin login, CRUD, publish, resume upload, contact form.
Requires the API on :8000 (seeded, admin account exists) and the built frontend served on :4173."""
import os, sys
from playwright.sync_api import sync_playwright

EMAIL, PW = os.environ["E2E_EMAIL"], os.environ["E2E_PASSWORD"]
SITE = "http://localhost:4173/"
errs, calls, results = [], [], []
def check(name, ok): results.append((name, ok)); print(("PASS " if ok else "FAIL ") + name)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})")
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.on("request", lambda r: "localhost:8000/api" in r.url and calls.append(r.url.split("/api/v1")[1]))
    # 1. public site is API-driven
    pg.goto(SITE); pg.wait_for_timeout(4500)
    check("public site calls /portfolio", "/portfolio" in calls)
    check("hero shows seeded name", "Nishat" in pg.inner_text(".hero-title"))
    check("8 project cards from DB", pg.locator(".project").count() == 8)
    # 2. admin guard + login
    pg.goto(SITE + "#/admin"); pg.wait_for_timeout(1500)
    check("unauthenticated /admin redirects to login", "#/admin/login" in pg.url)
    pg.fill("input[type=email]", EMAIL); pg.fill("input[type=password]", "wrong-password"); pg.click("button:has-text('Sign in')"); pg.wait_for_timeout(1000)
    check("wrong password shows error", pg.locator(".err").count() == 1)
    pg.fill("input[type=password]", PW); pg.click("button:has-text('Sign in')"); pg.wait_for_timeout(2000)
    check("login reaches dashboard", pg.locator("h1:has-text('Dashboard')").count() == 1)
    check("dashboard stats show 8 projects", pg.locator(".stat", has_text="Projects").inner_text().startswith("8"))
    # 3. create a skill in admin
    pg.goto(SITE + "#/admin/skills"); pg.wait_for_timeout(1200)
    pg.click("button:has-text('+ Add skill')"); pg.wait_for_timeout(600)
    pg.fill("#f-name", "E2E-Skill"); pg.select_option("#f-category_id", index=1); pg.click("button:has-text('Save')"); pg.wait_for_timeout(1200)
    check("skill appears in admin list", pg.locator("td:has-text('E2E-Skill')").count() == 1)
    # 4. create + publish a project
    pg.goto(SITE + "#/admin/projects"); pg.wait_for_timeout(1200)
    pg.click("button:has-text('+ Add project')"); pg.wait_for_timeout(600)
    pg.fill("#f-title", "E2E Project"); pg.fill("#f-slug", "e2e-project"); pg.fill("#f-short", "Created by the smoke test")
    pg.fill("#f-technologies", "Python, FastAPI"); pg.check("label:has-text('Published') input"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(1500)
    check("project saved", pg.locator("td:has-text('e2e-project')").count() == 1)
    # 5. resume upload
    open("/tmp/e2e.pdf", "wb").write(b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n")
    pg.goto(SITE + "#/admin/resume"); pg.wait_for_timeout(1200)
    pg.set_input_files("input[type=file]", "/tmp/e2e.pdf"); pg.wait_for_timeout(1500)
    check("resume upload confirmed", pg.locator("text=A resume is live").count() == 1)
    # 6. public site now shows new content (fresh load)
    pg.goto(SITE); pg.wait_for_timeout(1000); pg.reload(); pg.wait_for_timeout(4500)
    check("published project visible publicly", pg.locator(".project h3:has-text('E2E Project')").count() == 1)
    check("Download CV points at API resume", "/api/v1/resume" in pg.locator(".navcv").get_attribute("href"))
    check("new skill listed publicly", pg.locator(".skill-card li:has-text('E2E-Skill')").count() >= 1)
    # 7. contact form -> backend -> admin inbox
    pg.locator("#contact").scroll_into_view_if_needed(); pg.wait_for_timeout(1500)
    pg.fill(".form input[autocomplete=name]", "E2E Visitor"); pg.fill(".form input[type=email]", "visitor@example.com")
    pg.fill(".form textarea", "Hello, this is an automated end-to-end test message."); pg.click(".form button[type=submit]"); pg.wait_for_timeout(1800)
    check("contact form success message", "has been sent" in pg.inner_text(".status"))
    pg.goto(SITE + "#/admin/messages"); pg.wait_for_timeout(1500)
    check("message arrives in admin inbox", pg.locator(".msgs li", has_text="E2E Visitor").count() == 1)
    # 8. admin unpublish -> disappears publicly
    pg.goto(SITE + "#/admin/projects"); pg.wait_for_timeout(1200)
    pg.locator("tr", has_text="e2e-project").locator("button:has-text('Delete')").click(); pg.wait_for_timeout(500)
    pg.click(".dlg button.danger"); pg.wait_for_timeout(1200)
    check("project deleted in admin", pg.locator("td:has-text('e2e-project')").count() == 0)
    pg.screenshot(path="/tmp/admin_projects.png")
    ign = ("Failed to load resource",)
    bad = [e for e in errs if not e.startswith(ign)]
    check("no page/console errors", not bad)
    if bad: print(bad[:5])
    b.close()
sys.exit(0 if all(ok for _, ok in results) else 1)
