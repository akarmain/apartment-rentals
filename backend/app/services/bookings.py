from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Booking, BookingStatus, Listing, NotificationType, User
from app.repositories import BookingRepository, ListingRepository
from app.schemas import BookingCreate, BookingStatusUpdate
from app.services.notifications import NotificationService

AUTO_REJECT_COMMENT = "Даты уже заняты"


class BookingService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.bookings = BookingRepository(session)
        self.listings = ListingRepository(session)
        self.notifications = NotificationService(session)

    async def create(self, *, guest: User, payload: BookingCreate) -> Booking:
        listing = await self.listings.get_with_details(payload.listing_id)
        if listing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Listing was not found",
            )
        if not listing.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Listing is not active",
            )
        if listing.owner_id == guest.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot book your own listing",
            )
        if payload.guests_count > listing.max_guests:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Guests count exceeds listing capacity",
            )

        await self._ensure_no_confirmed_overlap(
            listing_id=listing.id,
            start_date=payload.start_date,
            end_date=payload.end_date,
        )

        booking = Booking(
            listing=listing,
            guest_user_id=guest.id,
            start_date=payload.start_date,
            end_date=payload.end_date,
            guests_count=payload.guests_count,
            status=BookingStatus.PENDING.value,
            guest_comment=payload.guest_comment,
        )
        await self.bookings.add(booking)

        await self.notifications.create_booking_notification(
            recipient=listing.owner,
            actor=guest,
            listing=listing,
            booking=booking,
            notification_type=NotificationType.BOOKING_REQUESTED,
            title="Новая заявка на бронирование",
            body="Гость отправил заявку на бронирование.",
        )

        await self.session.commit()
        await self.session.refresh(booking)
        booking.listing = listing
        return booking

    async def list_my(self, user: User) -> list[Booking]:
        return await self.bookings.list_by_guest(user.id)

    async def list_incoming(self, user: User) -> list[Booking]:
        return await self.bookings.list_incoming_for_owner(user.id)

    async def confirm(
        self,
        *,
        owner: User,
        booking_id: int,
        payload: BookingStatusUpdate,
    ) -> Booking:
        booking = await self._get_booking_with_listing(booking_id)
        listing = booking.listing
        self._ensure_listing_owner(user=owner, listing=listing)
        self._ensure_status(booking, allowed={BookingStatus.PENDING})

        await self._ensure_no_confirmed_overlap(
            listing_id=booking.listing_id,
            start_date=booking.start_date,
            end_date=booking.end_date,
            exclude_booking_id=booking.id,
        )

        now = datetime.now(timezone.utc)
        await self.bookings.set_status(
            booking,
            status=BookingStatus.CONFIRMED,
            owner_comment=payload.owner_comment,
            decided_at=now,
        )

        overlapping_pending = await self.bookings.list_overlapping_pending(
            listing_id=booking.listing_id,
            start_date=booking.start_date,
            end_date=booking.end_date,
            exclude_booking_id=booking.id,
        )
        for pending in overlapping_pending:
            await self.bookings.set_status(
                pending,
                status=BookingStatus.REJECTED,
                owner_comment=AUTO_REJECT_COMMENT,
                decided_at=now,
            )
            await self.notifications.create_booking_notification(
                recipient=pending.guest_user,
                actor=owner,
                listing=listing,
                booking=pending,
                notification_type=NotificationType.BOOKING_REJECTED,
                title="Заявка отклонена",
                body=AUTO_REJECT_COMMENT,
            )

        await self.notifications.create_booking_notification(
            recipient=booking.guest_user,
            actor=owner,
            listing=listing,
            booking=booking,
            notification_type=NotificationType.BOOKING_CONFIRMED,
            title="Бронирование подтверждено",
            body="Владелец подтвердил заявку на бронирование.",
        )

        await self.session.commit()
        await self.session.refresh(booking)
        booking.listing = listing
        return booking

    async def reject(
        self,
        *,
        owner: User,
        booking_id: int,
        payload: BookingStatusUpdate,
    ) -> Booking:
        booking = await self._get_booking_with_listing(booking_id)
        listing = booking.listing
        self._ensure_listing_owner(user=owner, listing=listing)
        self._ensure_status(booking, allowed={BookingStatus.PENDING})

        await self.bookings.set_status(
            booking,
            status=BookingStatus.REJECTED,
            owner_comment=payload.owner_comment,
            decided_at=datetime.now(timezone.utc),
        )
        await self.notifications.create_booking_notification(
            recipient=booking.guest_user,
            actor=owner,
            listing=listing,
            booking=booking,
            notification_type=NotificationType.BOOKING_REJECTED,
            title="Заявка отклонена",
            body=payload.owner_comment or "Владелец отклонил заявку.",
        )

        await self.session.commit()
        await self.session.refresh(booking)
        booking.listing = listing
        return booking

    async def cancel_by_owner(
        self,
        *,
        owner: User,
        booking_id: int,
        payload: BookingStatusUpdate,
    ) -> Booking:
        booking = await self._get_booking_with_listing(booking_id)
        listing = booking.listing
        self._ensure_listing_owner(user=owner, listing=listing)
        self._ensure_status(booking, allowed={BookingStatus.PENDING, BookingStatus.CONFIRMED})

        await self.bookings.set_status(
            booking,
            status=BookingStatus.CANCELED_BY_OWNER,
            owner_comment=payload.owner_comment,
            cancel_reason=payload.cancel_reason,
            canceled_at=datetime.now(timezone.utc),
        )
        await self.notifications.create_booking_notification(
            recipient=booking.guest_user,
            actor=owner,
            listing=listing,
            booking=booking,
            notification_type=NotificationType.BOOKING_CANCELED_BY_OWNER,
            title="Бронирование отменено владельцем",
            body=payload.cancel_reason or payload.owner_comment or "Владелец отменил бронирование.",
        )

        await self.session.commit()
        await self.session.refresh(booking)
        booking.listing = listing
        return booking

    async def cancel_by_user(
        self,
        *,
        guest: User,
        booking_id: int,
        payload: BookingStatusUpdate,
    ) -> Booking:
        booking = await self._get_booking_with_listing(booking_id)
        listing = booking.listing
        if booking.guest_user_id != guest.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the guest can cancel this booking",
            )
        self._ensure_status(booking, allowed={BookingStatus.PENDING, BookingStatus.CONFIRMED})

        await self.bookings.set_status(
            booking,
            status=BookingStatus.CANCELED_BY_USER,
            cancel_reason=payload.cancel_reason,
            canceled_at=datetime.now(timezone.utc),
        )
        await self.notifications.create_booking_notification(
            recipient=listing.owner,
            actor=guest,
            listing=listing,
            booking=booking,
            notification_type=NotificationType.BOOKING_CANCELED_BY_USER,
            title="Гость отменил бронирование",
            body=payload.cancel_reason or "Гость отменил заявку или бронь.",
        )

        await self.session.commit()
        await self.session.refresh(booking)
        booking.listing = listing
        return booking

    async def _get_booking_with_listing(self, booking_id: int) -> Booking:
        booking = await self.bookings.get_with_listing(booking_id)
        if booking is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Booking was not found",
            )
        return booking

    async def _ensure_no_confirmed_overlap(
        self,
        *,
        listing_id: int,
        start_date,
        end_date,
        exclude_booking_id: int | None = None,
    ) -> None:
        conflict = await self.bookings.get_conflicting_confirmed(
            listing_id=listing_id,
            start_date=start_date,
            end_date=end_date,
            exclude_booking_id=exclude_booking_id,
        )
        if conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Dates are already booked",
            )

    @staticmethod
    def _ensure_listing_owner(*, user: User, listing: Listing) -> None:
        if listing.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the listing owner can perform this action",
            )

    @staticmethod
    def _ensure_status(booking: Booking, *, allowed: set[BookingStatus]) -> None:
        current_status = BookingStatus(booking.status)
        if current_status not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Action is not allowed for booking status {booking.status}",
            )
