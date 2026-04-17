from datetime import datetime

from pydantic import Field

from app.schemas.base import ApiModel


class UserBase(ApiModel):
    account_key: str = Field(min_length=1, max_length=32)
    display_name: str = Field(min_length=1, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=32)
    avatar_url: str | None = Field(default=None, max_length=2048)


class UserCreate(UserBase):
    pass


class UserUpdate(ApiModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=32)
    avatar_url: str | None = Field(default=None, max_length=2048)


class UserRead(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
