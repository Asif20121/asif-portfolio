# Asif Mostofa Md. Nishat — Full-Stack Portfolio

React + Vite frontend (3D hero, animations) with a **FastAPI + PostgreSQL** backend and a built-in **admin dashboard**, so the whole portfolio can be edited without touching source code.

## Features
- Public site (unchanged design) loads profile, about, skills, experience, education, projects, certifications, testimonials, resume and links from the API in **one request** (`GET /api/v1/portfolio`).
- **Graceful fallback:** if the API is not configured or unreachable, the site renders the built-in content, so the GitHub Pages deployment never breaks.
- Admin dashboard (`#/admin`): dashboard stats and activity, CRUD for skills, experience, education, projects (publish/unpublish, feature, screenshots), certifications, testimonials; profile, about, website settings, resume upload, message inbox (search, read/unread, date filter, delete), password change.
- Contact form → stored in PostgreSQL → optional SMTP notification. **The message is kept even if email delivery fails.**
- Security: Argon2 password hashing, short-lived JWT access tokens + rotating single-use refresh tokens, account lockout, role-based access (admin / editor), rate limiting, strict upload validation, security headers, consistent error format.

## Architecture
```
portfolio/
├── frontend/          React + Vite (public site + /admin SPA)
│   └── src/{admin,components,context,services,assets}
├── backend/
│   ├── app/{api/v1,core,services,models.py,schemas.py,deps.py,seed.py,cli.py,main.py}
│   ├── migrations/    Alembic
│   └── tests/         pytest (SQLite or PostgreSQL)
├── scripts/e2e_smoke.py   browser end-to-end test
├── docker-compose.yml  db + backend + frontend
└── .env.example
```
**Routing note:** GitHub Pages is static hosting with no server-side routing, so the admin lives at `…/asif-portfolio/#/admin` (hash routing) and login at `#/admin/login`. With nginx/Docker the same hash URLs apply.

## Database (ER diagram)
```mermaid
erDiagram
  ADMIN_USERS ||--o{ REFRESH_TOKENS : has
  ADMIN_USERS ||--o{ ACTIVITY_LOGS : performs
  SKILL_CATEGORIES ||--o{ SKILLS : groups
  PROJECTS ||--o{ PROJECT_TECHNOLOGIES : uses
  PROJECTS ||--o{ PROJECT_IMAGES : shows
  PROJECTS }o--o{ PROJECT_CATEGORIES : "project_category_link"
  FILE_ASSETS ||--o{ PROJECT_IMAGES : stores
  PROFILE
  ABOUT
  SOCIAL_LINKS
  EXPERIENCE
  EDUCATION
  CERTIFICATIONS
  TESTIMONIALS
  ACHIEVEMENTS
  CONTACT_MESSAGES
  SITE_SETTINGS
```
All content tables have created/updated timestamps; most have soft deletion (`deleted_at`), unique constraints and indexes. Schema is managed only through Alembic migrations.

## Quick start — Docker (Windows 11)
1. Install **Docker Desktop** (WSL 2 backend) and **Git**. Start Docker Desktop.
2. In PowerShell:
   ```powershell
   git clone https://github.com/Asif20121/asif-portfolio.git; cd asif-portfolio
   Copy-Item .env.example .env
   python -c "import secrets; print(secrets.token_urlsafe(48))"   # paste the output as SECRET_KEY in .env
   notepad .env                                                     # also set POSTGRES_PASSWORD
   docker compose up --build
   ```
3. Create your admin account (there is **no default account**):
   ```powershell
   docker compose exec backend python -m app.cli create-admin --email you@example.com --name "Your Name"
   ```
4. Open the site at http://localhost:8080, admin at http://localhost:8080/#/admin, API docs at http://localhost:8000/docs.

On first start `SEED_ON_START=true` loads the portfolio content into the empty database (idempotent: skipped when data exists).

## Local development without Docker
```powershell
# Backend (needs PostgreSQL, or leave DATABASE_URL unset to use SQLite for development)
cd backend
py -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
$env:SECRET_KEY = "any-random-string-of-32-plus-characters-here"
alembic upgrade head
python -m app.cli seed
python -m app.cli create-admin --email you@example.com
uvicorn app.main:app --reload            # http://localhost:8000/docs

# Frontend (new terminal)
cd frontend
npm install
$env:VITE_API_BASE_URL = "http://localhost:8000/api/v1"
npm run dev                              # http://localhost:5173
```
Without `VITE_API_BASE_URL` the frontend uses its built-in content and the FormSubmit contact fallback.

## Environment variables
See `.env.example` (all variables documented). Required: `SECRET_KEY` (32+ chars, no default), `DATABASE_URL` / `POSTGRES_PASSWORD`. Never commit `.env`.

## API
Interactive docs at `/docs` (Swagger) and `/redoc`. Public `GET`s return **published content only**; every write and every `/admin/*` route needs a Bearer token. Errors share one shape: `{"error": {"code", "message", "details"}}`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`, `POST /auth/change-password` |
| Content | `/profile`, `/about`, `/skills`, `/skill-categories`, `/experience`, `/education`, `/projects` (+`/{slug}`), `/certifications`, `/testimonials`, `/achievements`, `/social-links`, `/settings`, `/portfolio` |
| Contact | `POST /contact`; admin: `GET/PATCH/DELETE /admin/messages[/{id}]` |
| Files | `POST/DELETE /admin/resume`, `GET /resume`, `POST /admin/upload/image`, `/admin/upload/certificate`, `GET /media/{file}` |
| Admin | `GET /admin/dashboard/stats`, `/admin/dashboard/recent-activity`, `PUT /admin/settings` |
| Health | `GET /health` |

## Testing
```bash
cd backend && SECRET_KEY=<32+ chars> python -m pytest -q                       # SQLite
SECRET_KEY=<...> TEST_DATABASE_URL=postgresql+psycopg://user:pw@host/db python -m pytest -q   # PostgreSQL
cd frontend && npm run build
# browser end-to-end (API on :8000 seeded + admin created, built frontend on :4173):
E2E_EMAIL=... E2E_PASSWORD=... python scripts/e2e_smoke.py
```
Tests run the real Alembic migrations. They cover auth (lockout, refresh rotation, forged/expired tokens), authorization, CRUD, validation, publishing rules, contact (rate limit, honeypot, mail failure), and upload security.

## Deployment
GitHub Pages hosts only the **static frontend**. Deploy the API and database separately:
1. **Database:** any managed PostgreSQL (e.g. Neon, Supabase, Render, Railway). Free tiers change and may pause or expire — check current terms.
2. **Backend:** deploy `backend/` (Dockerfile included) to Render, Railway, Fly.io or a VPS. Set the environment variables, `ENVIRONMENT=production`, `PUBLIC_BASE_URL=https://<your-api-domain>`, `CORS_ORIGINS=https://asif20121.github.io`, `TRUST_PROXY=true` (behind the platform proxy). The container runs `alembic upgrade head` on start. Create the admin with the CLI in the platform's shell.
3. **Uploads:** the default storage is the container's disk. **Free tiers often have ephemeral disks**, so uploaded resumes and images would disappear on redeploy. Attach a persistent volume, or implement the `Storage` interface in `backend/app/services/files.py` for S3/R2/GCS (the abstraction is already in place; a cloud driver is not included).
4. **Frontend:** in GitHub, Settings → Secrets and variables → Actions → *Variables*, add `VITE_API_BASE_URL=https://<your-api-domain>/api/v1`, then push to `main`. In Settings → Pages set Source to **GitHub Actions**.
5. HTTPS is provided by the hosting platform; the API refuses wildcard CORS.

## Troubleshooting
- **`SECRET_KEY` validation error on start** — it must be set and at least 32 characters.
- **Admin shows "Backend not configured"** — the frontend was built without `VITE_API_BASE_URL`.
- **CORS errors in the browser** — add the exact frontend origin (scheme + host, no trailing slash) to `CORS_ORIGINS`.
- **Account locked** — after 5 failed logins the account is locked for 15 minutes.
- **Images/resume vanish after redeploy** — ephemeral disk; see Deployment step 3.
- **Contact emails not arriving** — check `SMTP_*`/`NOTIFY_EMAIL`; message status shows `sent`, `failed` or `disabled` in the admin inbox. Messages are never lost.
