import secrets
from datetime import timedelta

from sqlalchemy.orm import Session

from app.config import settings
from app.models import PasswordResetToken, User
from app.services.auth import hash_password, revoke_user_tokens
from app.services.email import EmailNotConfiguredError, send_email
from app.utils.time import as_utc, utcnow

RESET_EXPIRE_HOURS = 1


def _issue_reset_token(db: Session, user: User) -> str:
    db.query(PasswordResetToken).filter(PasswordResetToken.user_id == user.id).delete()
    token = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            token=token,
            user_id=user.id,
            expires_at=utcnow() + timedelta(hours=RESET_EXPIRE_HOURS),
        )
    )
    return token


def send_reset_email(email: str, token: str) -> None:
    reset_url = f"{settings.app_url.rstrip('/')}/reset-password#token={token}"
    send_email(
        to_email=email,
        subject="Reset your Invoicer password",
        body=(
            "You requested a password reset for your Invoicer account.\n\n"
            f"Reset your password: {reset_url}\n\n"
            f"This link expires in {RESET_EXPIRE_HOURS} hour(s).\n\n"
            "If you did not request this, you can ignore this email."
        ),
    )


def request_password_reset(db: Session, email: str) -> None:
    normalized = email.strip().lower()
    user = db.query(User).filter(User.email == normalized).first()
    if not user:
        return

    token = _issue_reset_token(db, user)
    try:
        send_reset_email(user.email, token)
        db.commit()
    except EmailNotConfiguredError as exc:
        db.rollback()
        raise ValueError(
            "SMTP is not configured. Set SMTP_HOST and SMTP_FROM in your environment."
        ) from exc
    except Exception as exc:
        db.rollback()
        raise ValueError(f"Failed to send reset email: {exc}") from exc


def reset_password(db: Session, token: str, new_password: str) -> None:
    record = db.query(PasswordResetToken).filter(PasswordResetToken.token == token).first()
    if not record or as_utc(record.expires_at) < utcnow():
        raise ValueError("Invalid or expired reset token")

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise ValueError("Invalid or expired reset token")

    user.password_hash = hash_password(new_password)
    db.delete(record)
    revoke_user_tokens(db, user)