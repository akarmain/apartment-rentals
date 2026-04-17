from datetime import date, datetime
from decimal import Decimal

from pydantic import Field, model_validator

from app.models.enums import BookingStatus
from app.schemas.base import ApiModel


class BookingBase(ApiModel):
    listing_id: int
    start_date: date
    end_date: date
    guests_count: int = Field(gt=0)
    guest_comment: str | None = None

    @model_validator(mode="after")
    def validate_date_range(self) -> "BookingBase":
        if self.end_date <= self.start_date:
            msg = "end_date must be later than start_date"
            raise ValueError(msg)
        return self


class BookingCreate(BookingBase):
    pass


class BookingStatusUpdate(ApiModel):
    owner_comment: str | None = None
    cancel_reason: str | None = None


class BookingListingRead(ApiModel):
    id: int
    title: str
    location_label: str
    price_per_night: Decimal


class BookingRead(BookingBase):
    id: int
    guest_user_id: int
    listing: BookingListingRead | None = None
    status: BookingStatus
    owner_comment: str | None = None
    cancel_reason: str | None = None
    created_at: datetime
    updated_at: datetime
    decided_at: datetime | None = None
    canceled_at: datetime | None = None
