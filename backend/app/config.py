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


def validate_production_settings() -> None:
    if not settings.production:
        return
    secret = settings.jwt_secret.strip()
    if secret in WEAK_JWT_SECRETS or len(secret) < 32:
        raise RuntimeError(
            "JWT_SECRET must be a strong random value (at least 32 characters) when "
            "PRODUCTION=true. Generate one with: openssl rand -hex 32"
        )


def public_error_message(detail: str) -> str:
    if settings.production:
        return "An error occurred processing your request"
    return detail