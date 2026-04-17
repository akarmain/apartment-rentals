from datetime import datetime

from pydantic import Field

from app.models.enums import NotificationType
from app.schemas.base import ApiModel


class NotificationCreate(ApiModel):
    recipient_user_id: int
    actor_user_id: int | None = None
    listing_id: int | None = None
    booking_id: int | None = None
    type: NotificationType
    title: str = Field(min_length=1, max_length=180)
    body: str = Field(min_length=1)
    is_read: bool = False


class NotificationRead(NotificationCreate):
    id: int
    created_at: datetime
    read_at: datetime | None = None
