from fastapi import APIRouter, File, UploadFile, status

from app.api.dependencies import CurrentUserDep
from app.core.config import get_settings
from app.schemas import UploadResponse
from app.services import UploadService

router = APIRouter(prefix="/uploads", tags=["uploads"])


@router.post(
    "/listing-image",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_listing_image(
    current_user: CurrentUserDep,
    file: UploadFile = File(...),
) -> UploadResponse:
    _ = current_user
    return await UploadService(get_settings()).upload_listing_image(file)
