import logging
from contextlib import asynccontextmanager
from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.api.v1 import auth, content, portfolio, uploads
from app.core.config import get_settings
from app.db import SessionLocal

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("portfolio")


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(title="Portfolio API", version="1.0.0", description="Backend for Asif Mostofa Md. Nishat's portfolio.", docs_url="/docs", redoc_url="/redoc")
    app.add_middleware(CORSMiddleware, allow_origins=s.cors_list, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
                       allow_headers=["Authorization", "Content-Type"], allow_credentials=False, max_age=600)

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        resp = await call_next(request)
        resp.headers.update({"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
                             "Permissions-Policy": "camera=(), microphone=(), geolocation=()"})
        if s.is_prod:
            resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return resp

    def err(status: int, code: str, message: str, details=None):
        return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status_code=status)

    @app.exception_handler(StarletteHTTPException)
    async def http_err(_: Request, e: StarletteHTTPException):
        resp = err(e.status_code, f"http_{e.status_code}", str(e.detail))
        for k, v in (e.headers or {}).items():
            resp.headers[k] = v
        return resp

    @app.exception_handler(RequestValidationError)
    async def val_err(_: Request, e: RequestValidationError):
        details = [{"field": ".".join(str(x) for x in d["loc"][1:]), "message": d["msg"]} for d in e.errors()]
        return err(422, "validation_error", "Request validation failed", details)

    @app.exception_handler(Exception)
    async def unhandled(request: Request, e: Exception):
        log.exception("Unhandled error on %s %s", request.method, request.url.path)
        return err(500, "internal_error", "Something went wrong on our side.")

    api = APIRouter(prefix="/api/v1")
    for r in (auth.router, content.router, portfolio.router, uploads.router):
        api.include_router(r)
    app.include_router(api)
    app.include_router(uploads.media_router)

    @app.get("/health", tags=["health"])
    def health():
        try:
            with SessionLocal() as db:
                db.execute(text("SELECT 1"))
            return {"status": "ok"}
        except Exception:  # noqa: BLE001
            return JSONResponse({"status": "degraded"}, status_code=503)

    return app


app = create_app()
