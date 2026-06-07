from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import BusinessProfile, User
from app.services.auth import decode_access_token

security = HTTPBearer(auto_error=False)


def get_current_user(
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> User:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Not authenticated")

    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.id == int(payload["sub"]))
        .first()
    )
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    if not user.profile:
        profile = BusinessProfile(user_id=user.id, email=user.email)
        db.add(profile)
        db.commit()
        db.refresh(user)

    return user