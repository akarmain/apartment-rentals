from datetime import date, datetime
from decimal import Decimal

from pydantic import Field

from app.schemas.base import ApiModel


class ListingImageBase(ApiModel):
    image_url: str = Field(min_length=1, max_length=2048)
    s3_key: str = Field(min_length=1, max_length=512)
    sort_order: int = Field(default=0, ge=0)
    is_cover: bool = False


class ListingImageCreate(ListingImageBase):
    pass


class ListingImageRead(ListingImageBase):
    id: int
    listing_id: int
    created_at: datetime


class ListingAmenityBase(ApiModel):
    amenity_name: str = Field(min_length=1, max_length=120)


class ListingAmenityCreate(ListingAmenityBase):
    pass


class ListingAmenityRead(ListingAmenityBase):
    id: int
    listing_id: int
    created_at: datetime


class ListingUnavailableRange(ApiModel):
    start_date: date
    end_date: date


class ListingBase(ApiModel):
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(min_length=1)
    price_per_night: Decimal = Field(gt=0)
    max_guests: int = Field(gt=0)
    country: str | None = Field(default=None, max_length=80)
    city: str = Field(min_length=1, max_length=120)
    district: str | None = Field(default=None, max_length=120)
    address_line: str | None = Field(default=None, max_length=255)
    location_label: str = Field(min_length=1, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    contact_name: str = Field(min_length=1, max_length=120)
    contact_phone: str | None = Field(default=None, max_length=32)
    contact_email: str | None = Field(default=None, max_length=255)
    is_active: bool = True


class ListingCreate(ListingBase):
    images: list[ListingImageCreate] = Field(default_factory=list)
    amenities: list[ListingAmenityCreate] = Field(default_factory=list)


class ListingUpdate(ApiModel):
    title: str | None = Field(default=None, min_length=1, max_length=180)
    description: str | None = Field(default=None, min_length=1)
    price_per_night: Decimal | None = Field(default=None, gt=0)
    max_guests: int | None = Field(default=None, gt=0)
    country: str | None = Field(default=None, max_length=80)
    city: str | None = Field(default=None, min_length=1, max_length=120)
    district: str | None = Field(default=None, max_length=120)
    address_line: str | None = Field(default=None, max_length=255)
    location_label: str | None = Field(default=None, min_length=1, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    contact_name: str | None = Field(default=None, min_length=1, max_length=120)
    contact_phone: str | None = Field(default=None, max_length=32)
    contact_email: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None
    images: list[ListingImageCreate] | None = None
    amenities: list[ListingAmenityCreate] | None = None


class ListingRead(ListingBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime
    images: list[ListingImageRead] = Field(default_factory=list)
    amenities: list[ListingAmenityRead] = Field(default_factory=list)
    unavailable_ranges: list[ListingUnavailableRange] = Field(default_factory=list)
