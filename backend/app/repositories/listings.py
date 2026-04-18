from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Booking, BookingStatus, Listing
from app.repositories.base import BaseRepository


class ListingRepository(BaseRepository[Listing]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, Listing)

    async def get_with_details(self, listing_id: int) -> Listing | None:
        statement = (
            select(Listing)
            .options(
                selectinload(Listing.owner),
                selectinload(Listing.images),
                selectinload(Listing.amenities),
                selectinload(Listing.bookings),
            )
            .where(Listing.id == listing_id)
        )
        return await self.session.scalar(statement)

    async def list_active(self, *, limit: int = 100, offset: int = 0) -> list[Listing]:
        statement = (
            select(Listing)
            .options(
                selectinload(Listing.owner),
                selectinload(Listing.images),
                selectinload(Listing.amenities),
            )
            .where(Listing.is_active.is_(True))
            .order_by(Listing.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        result = await self.session.scalars(statement)
        return list(result)

    async def list_by_owner(
        self, owner_id: int, *, limit: int = 100, offset: int = 0
    ) -> list[Listing]:
        statement = (
            select(Listing)
            .options(
                selectinload(Listing.owner),
                selectinload(Listing.images),
                selectinload(Listing.amenities),
            )
            .where(Listing.owner_id == owner_id)
            .order_by(Listing.updated_at.desc())
            .limit(limit)
            .offset(offset)
        )
        result = await self.session.scalars(statement)
        return list(result)

    async def search(
        self,
        *,
        date_from: date | None = None,
        date_to: date | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        guests: int | None = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list[Listing]:
        statement = (
            select(Listing)
            .options(
                selectinload(Listing.owner),
                selectinload(Listing.images),
                selectinload(Listing.amenities),
            )
            .where(Listing.is_active.is_(True))
        )

        if min_price is not None:
            statement = statement.where(Listing.price_per_night >= min_price)
        if max_price is not None:
            statement = statement.where(Listing.price_per_night <= max_price)
        if guests is not None:
            statement = statement.where(Listing.max_guests >= guests)
        if date_from is not None and date_to is not None:
            conflict_exists = (
                select(Booking.id)
                .where(
                    Booking.listing_id == Listing.id,
                    Booking.status == BookingStatus.CONFIRMED.value,
                    Booking.start_date <= date_to,
                    date_from <= Booking.end_date,
                )
                .exists()
            )
            statement = statement.where(~conflict_exists)

        statement = statement.order_by(Listing.created_at.desc()).limit(limit).offset(offset)
        result = await self.session.scalars(statement)
        return list(result)
