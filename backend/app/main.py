import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware

from app.database import check_db_connection
from app.routers import admin, auth, faculty, hod, principal, requests, students

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

logger = logging.getLogger("viit_smart_pass")

DEFAULT_CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
]


def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return DEFAULT_CORS_ORIGINS
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    return origins or DEFAULT_CORS_ORIGINS


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Validate Supabase connectivity on application startup."""
    try:
        check_db_connection()
        logger.info("Supabase connectivity verified.")
    except Exception as exc:
        logger.error("Supabase connectivity check failed on startup: %s", exc)
    yield


app = FastAPI(
    title="VIIT Smart Pass API",
    description="Role-based student permission approval workflow backend for VIIT.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# Configure CORS for both React frontends (college-frontend & admin-frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# Register all routers
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(faculty.router)
app.include_router(hod.router)
app.include_router(principal.router)
app.include_router(admin.router)
app.include_router(requests.router)


@app.get("/", tags=["General"])
def root() -> dict[str, str]:
    """API root endpoint."""
    return {
        "service": "VIIT Smart Pass API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["General"])
def health_check() -> dict[str, str]:
    """Check live Supabase connectivity."""
    try:
        check_db_connection()
        return {"status": "healthy", "database": "connected"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase connection unavailable.",
        )
