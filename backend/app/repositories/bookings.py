from datetime import date

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Booking, BookingStatus, Listing
from app.repositories.base import BaseRepository


class BookingRepository(BaseRepository[Booking]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, Booking)

    async def list_by_guest(self, guest_user_id: int) -> list[Booking]:
        statement = (
            select(Booking)
            .options(selectinload(Booking.listing).selectinload(Listing.owner))
            .where(Booking.guest_user_id == guest_user_id)
            .order_by(Booking.created_at.desc())
        )
        result = await self.session.scalars(statement)
        return list(result)

    async def list_incoming_for_owner(self, owner_id: int) -> list[Booking]:
        statement = (
            select(Booking)
            .join(Booking.listing)
            .options(
                selectinload(Booking.listing).selectinload(Listing.owner),
                selectinload(Booking.guest_user),
            )
            .where(Listing.owner_id == owner_id)
            .order_by(Booking.created_at.desc())
        )
        result = await self.session.scalars(statement)
        return list(result)

    async def get_conflicting_confirmed(
        self,
        *,
        listing_id: int,
        start_date: date,
        end_date: date,
        exclude_booking_id: int | None = None,
    ) -> Booking | None:
        statement = select(Booking).where(
            Booking.listing_id == listing_id,
            Booking.status == BookingStatus.CONFIRMED.value,
            Booking.start_date <= end_date,
            start_date <= Booking.end_date,
        )

        if exclude_booking_id is not None:
            statement = statement.where(Booking.id != exclude_booking_id)

        return await self.session.scalar(statement.limit(1))

    async def list_overlapping_pending(
        self,
        *,
        listing_id: int,
        start_date: date,
        end_date: date,
        exclude_booking_id: int | None = None,
    ) -> list[Booking]:
        statement = (
            select(Booking)
            .options(selectinload(Booking.guest_user))
            .where(
                Booking.listing_id == listing_id,
                Booking.status == BookingStatus.PENDING.value,
                Booking.start_date <= end_date,
                start_date <= Booking.end_date,
            )
        )

        if exclude_booking_id is not None:
            statement = statement.where(Booking.id != exclude_booking_id)

        result = await self.session.scalars(statement)
        return list(result)

    async def get_with_listing(self, booking_id: int) -> Booking | None:
        statement = (
            select(Booking)
            .options(
                selectinload(Booking.listing).selectinload(Listing.owner),
                selectinload(Booking.guest_user),
            )
            .where(Booking.id == booking_id)
        )
        return await self.session.scalar(statement)

    async def set_status(
        self,
        booking: Booking,
        *,
        status: BookingStatus,
        owner_comment: str | None = None,
        cancel_reason: str | None = None,
        decided_at: datetime | None = None,
        canceled_at: datetime | None = None,
    ) -> Booking:
        booking.status = status.value

        if owner_comment is not None:
            booking.owner_comment = owner_comment
        if cancel_reason is not None:
            booking.cancel_reason = cancel_reason
        if decided_at is not None:
            booking.decided_at = decided_at
        if canceled_at is not None:
            booking.canceled_at = canceled_at

        await self.session.flush()
        return booking
