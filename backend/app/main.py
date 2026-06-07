from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.config import settings, validate_production_settings
from app.database import Base, engine
from app.routers import auth, clients, invoices, profile

validate_production_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Invoicer API",
    version="0.2.1",
    lifespan=lifespan,
    docs_url=None if settings.production else "/docs",
    redoc_url=None if settings.production else "/redoc",
    openapi_url=None if settings.production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(IntegrityError)
async def integrity_error_handler(_request: Request, exc: IntegrityError) -> JSONResponse:
    message = "This action conflicts with existing data"
    orig = str(exc.orig).lower()
    if "clients" in orig:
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
    return {"status": "ok"}