from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import BusinessProfile, User


def ensure_business_profile(db: Session, user: User) -> BusinessProfile:
    if user.profile:
        return user.profile

    profile = BusinessProfile(user_id=user.id, email=user.email)
    db.add(profile)
    try:
        db.commit()
        db.refresh(profile)
        return profile
    except IntegrityError:
        db.rollback()
        db.refresh(user)
        if user.profile:
            return user.profile
        raise