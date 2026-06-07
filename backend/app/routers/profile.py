from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import BusinessProfile, User
from app.schemas import BusinessProfileResponse, BusinessProfileUpdate
from app.services.profile import ensure_business_profile

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=BusinessProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BusinessProfile:
    return ensure_business_profile(db, user)


@router.put("", response_model=BusinessProfileResponse)
def update_profile(
    payload: BusinessProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BusinessProfile:
    profile = ensure_business_profile(db, user)
    for key, value in payload.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile