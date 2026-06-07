from fastapi import APIRouter, Depends

from app.deps import get_current_user
from app.models import User
from app.schemas import UsageResponse

router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("", response_model=UsageResponse)
def usage(_user: User = Depends(get_current_user)) -> UsageResponse:
    return UsageResponse(unlimited=True)