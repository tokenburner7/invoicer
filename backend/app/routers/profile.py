from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import BusinessProfile, User
from app.schemas import BusinessProfileResponse, BusinessProfileUpdate

router = APIRouter(prefix="/profile", tags=["profile"])


def _ensure_profile(db: Session, user: User) -> BusinessProfile:
    if user.profile:
        return user.profile
    profile = BusinessProfile(user_id=user.id, email=user.email)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("", response_model=BusinessProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BusinessProfile:
    return _ensure_profile(db, user)


@router.put("", response_model=BusinessProfileResponse)
def update_profile(
    payload: BusinessProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BusinessProfile:
    profile = _ensure_profile(db, user)
    for key, value in payload.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile