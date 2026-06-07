from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET = "change-me-in-production-use-openssl-rand"

WEAK_JWT_SECRETS = frozenset(
    {
        DEFAULT_JWT_SECRET,
        "change-me-in-production",
        "change-me-use-openssl-rand-hex-32",
        "change-me-run-openssl-rand-hex-32",
        "change-me-in-production-use-openssl-rand",
    }
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./invoicer.db"
    cors_origins: str = "http://localhost:3000"
    jwt_secret: str = DEFAULT_JWT_SECRET
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7
    cookie_secure: bool = False
    cookie_samesite: str = "lax"
    production: bool = False
    app_url: str = "http://localhost:3000"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_tls: bool = True


settings = Settings()


def cors_origin_list() -> list[str]:
    return [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]


def validate_production_settings() -> None:
    secret = settings.jwt_secret.strip()
    if not secret or secret in WEAK_JWT_SECRETS or len(secret) < 32:
        if settings.production:
            raise RuntimeError(
                "JWT_SECRET must be a strong random value (at least 32 characters) when "
                "PRODUCTION=true. Generate one with: openssl rand -hex 32"
            )
        if not secret:
            import warnings

            warnings.warn(
                "JWT_SECRET is empty — set a strong secret before exposing this instance.",
                stacklevel=2,
            )

    if settings.production:
        if not settings.cookie_secure:
            raise RuntimeError("COOKIE_SECURE must be true when PRODUCTION=true")
        if not cors_origin_list():
            raise RuntimeError("CORS_ORIGINS must include at least one origin when PRODUCTION=true")
        if not settings.app_url.startswith("https://"):
            raise RuntimeError("APP_URL must use https:// when PRODUCTION=true")


def public_error_message(detail: str) -> str:
    if settings.production:
        return "An error occurred processing your request"
    return detail