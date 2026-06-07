from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.config import public_error_message, settings
from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)
from app.services.auth import (
    authenticate_user,
    create_access_token,
    decode_access_token,
    register_user,
    revoke_user_tokens,
)
from app.services.cookies import AUTH_COOKIE_NAME
from app.services.password_reset import request_password_reset, reset_password
from app.services.rate_limit import check_rate_limit

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )


def _clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(
    request: Request,
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    check_rate_limit(request, "auth:register", 5, 3600)
    try:
        user = register_user(db, payload.email, payload.password)
    except ValueError as exc:
        detail = public_error_message(str(exc)) if "already registered" in str(exc).lower() else str(exc)
        raise HTTPException(status_code=409, detail=detail) from exc

    token = create_access_token(user)
    _set_auth_cookie(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(
    request: Request,
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    check_rate_limit(request, "auth:login", 10, 60)
    user = authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user)
    _set_auth_cookie(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)) -> dict[str, bool]:
    token = request.cookies.get(AUTH_COOKIE_NAME)
    if token:
        payload = decode_access_token(token)
        if payload and "sub" in payload:
            try:
                user_id = int(payload["sub"])
                user = db.query(User).filter(User.id == user_id).first()
                if user:
                    revoke_user_tokens(db, user)
            except (TypeError, ValueError):
                pass
    _clear_auth_cookie(response)
    return {"ok": True}


@router.post("/forgot-password")
def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    check_rate_limit(request, "auth:forgot", 3, 3600)
    try:
        request_password_reset(db, payload.email)
    except ValueError as exc:
        msg = str(exc)
        detail = msg if "SMTP is not configured" in msg else public_error_message(msg)
        raise HTTPException(status_code=503, detail=detail) from exc
    return {"message": "If that email exists, a reset link has been sent."}


@router.post("/reset-password")
def reset_password_route(
    request: Request,
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    check_rate_limit(request, "auth:reset", 5, 3600)
    try:
        reset_password(db, payload.token, payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"message": "Password updated. You can sign in now."}


@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)) -> User:
    return user