# Development progress

| Stage | Status |
|---|---|
| 1 Audit & monorepo | Done. Frontend moved to `frontend/`; static content in `src/data.js` identified as the source for seed data. |
| 2 Backend + models | Done. 21 tables via SQLAlchemy 2 models. |
| 3 Migrations + auth | Done. Alembic initial migration; Argon2, JWT access + rotating refresh, lockout, roles. |
| 4 Public/admin APIs | Done. ~50 endpoints, pagination/filter/sort, uniform errors. |
| 5 Admin dashboard | Done. Hash-routed SPA inside the frontend. |
| 6 Frontend integration | Done. API bundle + static fallback; design preserved. |
| 7 Contact, email, files | Done. SMTP is implemented but **not tested against a real SMTP server** (failure path is tested). |
| 8 Security + tests | Done. 37 backend tests pass on SQLite **and** PostgreSQL 16; 17-step browser e2e passes. |
| 9 Docker + deploy | Files written. **Docker/compose could not be run in the build sandbox**; YAML validated only. |
| 10 Docs | Done (README). |

## Known gaps / not done
- No frontend unit tests (Vitest); frontend is covered by the browser e2e script and the production build only.
- No cloud object-storage driver (interface only); local disk storage.
- Admin sessions are kept in `sessionStorage` (cleared on tab close). Acceptable for a single-owner dashboard; move to HttpOnly cookies if the API and site share a domain.
- Rate limiting is in-process (per instance); use Redis if you run multiple instances.
- Testimonials/achievements tables exist; the public site renders testimonials only when at least one is published.
- Project screenshots uploaded in the admin override the bundled previews; the bundled mockup images remain in the frontend bundle.
