from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.config import cors_origin_list, settings, validate_production_settings
from app.database import Base, engine
from app.routers import auth, clients, invoices, profile

validate_production_settings()


def _migrate_sqlite_schema() -> None:
    if not settings.database_url.startswith("sqlite"):
        return
    with engine.begin() as conn:
        columns = conn.execute(text("PRAGMA table_info(users)")).fetchall()
        names = {row[1] for row in columns}
        if "token_version" not in names:
            conn.execute(
                text("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0")
            )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _migrate_sqlite_schema()
    yield


app = FastAPI(
    title="Invoicer API",
    version="0.2.2",
    lifespan=lifespan,
    docs_url=None if settings.production else "/docs",
    redoc_url=None if settings.production else "/redoc",
    openapi_url=None if settings.production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origin_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(IntegrityError)
async def integrity_error_handler(_request: Request, exc: IntegrityError) -> JSONResponse:
    message = "This action conflicts with existing data"
    orig = str(exc.orig).lower()
    if "clients" in orig and "invoice" in orig:
        message = "Cannot delete client with existing invoices"
    elif "uq_invoices_user_number" in orig or ("invoices" in orig and "number" in orig):
        message = "Document number conflict. Please retry."
    return JSONResponse(status_code=409, content={"detail": message})


app.include_router(auth.router, prefix="/api")
app.include_router(clients.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(invoices.router, prefix="/api")


@app.get("/health")
def health() -> dict[str, str]:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok"}