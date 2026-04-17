from collections.abc import AsyncGenerator
from datetime import date
from decimal import Decimal

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.base import Base
from app.models import Booking, BookingStatus, Listing, User


@pytest.fixture
async def session() -> AsyncGenerator[AsyncSession, None]:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session

    await engine.dispose()


@pytest.fixture
async def users(session: AsyncSession) -> dict[str, User]:
    owner = User(account_key="owner", display_name="Owner", email="owner@example.test")
    guest = User(account_key="guest", display_name="Guest", email="guest@example.test")
    other = User(account_key="other", display_name="Other", email="other@example.test")
    session.add_all([owner, guest, other])
    await session.commit()
    return {"owner": owner, "guest": guest, "other": other}


@pytest.fixture
async def listing(session: AsyncSession, users: dict[str, User]) -> Listing:
    listing = Listing(
        owner_id=users["owner"].id,
        title="Test listing",
        description="A listing for service tests",
        price_per_night=Decimal("100.00"),
        max_guests=4,
        country="Russia",
        city="Moscow",
        location_label="Moscow",
        contact_name="Owner",
        is_active=True,
    )
    session.add(listing)
    await session.commit()
    return listing


async def create_booking(
    session: AsyncSession,
    *,
    listing: Listing,
    guest: User,
    start_date: date,
    end_date: date,
    status: BookingStatus = BookingStatus.PENDING,
) -> Booking:
    booking = Booking(
        listing_id=listing.id,
        guest_user_id=guest.id,
        start_date=start_date,
        end_date=end_date,
        guests_count=2,
        status=status.value,
    )
    session.add(booking)
    await session.commit()
    return booking


async def create_listing(
    session: AsyncSession,
    *,
    owner: User,
    title: str,
    price_per_night: Decimal = Decimal("100.00"),
    max_guests: int = 4,
    city: str = "Moscow",
    latitude: Decimal | None = Decimal("55.755800"),
    longitude: Decimal | None = Decimal("37.617300"),
    is_active: bool = True,
) -> Listing:
    listing = Listing(
        owner_id=owner.id,
        title=title,
        description=f"{title} description",
        price_per_night=price_per_night,
        max_guests=max_guests,
        country="Russia",
        city=city,
        location_label=city,
        latitude=latitude,
        longitude=longitude,
        contact_name=owner.display_name,
        is_active=is_active,
    )
    session.add(listing)
    await session.commit()
    return listing
