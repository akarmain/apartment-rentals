from pydantic import Field

from app.schemas.base import ApiModel


class UploadResponse(ApiModel):
    image_url: str = Field(min_length=1, max_length=2048)
    s3_key: str = Field(min_length=1, max_length=512)
