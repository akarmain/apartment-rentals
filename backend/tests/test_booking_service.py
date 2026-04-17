from datetime import date

import pytest
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Booking, BookingStatus, Notification, NotificationType
from app.schemas import BookingCreate, BookingStatusUpdate
from app.services.bookings import AUTO_REJECT_COMMENT, BookingService
from tests.conftest import create_booking


async def test_create_booking_rejects_inclusive_confirmed_overlap(
    session: AsyncSession,
    users,
    listing,
) -> None:
    await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 5),
        status=BookingStatus.CONFIRMED,
    )

    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 5),
        endDate=date(2026, 5, 7),
        guestsCount=2,
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).create(guest=users["guest"], payload=payload)

    assert exc.value.status_code == status.HTTP_409_CONFLICT


async def test_create_booking_allows_non_overlapping_dates(
    session: AsyncSession,
    users,
    listing,
) -> None:
    await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 5),
        status=BookingStatus.CONFIRMED,
    )

    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 6),
        endDate=date(2026, 5, 8),
        guestsCount=2,
    )

    booking = await BookingService(session).create(guest=users["guest"], payload=payload)

    assert booking.status == BookingStatus.PENDING.value
    assert booking.listing_id == listing.id


async def test_create_booking_rejects_inactive_listing(
    session: AsyncSession, users, listing
) -> None:
    listing.is_active = False
    await session.commit()

    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 10),
        endDate=date(2026, 5, 12),
        guestsCount=2,
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).create(guest=users["guest"], payload=payload)

    assert exc.value.status_code == status.HTTP_400_BAD_REQUEST


async def test_create_booking_rejects_capacity_overflow(
    session: AsyncSession, users, listing
) -> None:
    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 10),
        endDate=date(2026, 5, 12),
        guestsCount=listing.max_guests + 1,
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).create(guest=users["guest"], payload=payload)

    assert exc.value.status_code == status.HTTP_400_BAD_REQUEST


async def test_user_cannot_book_own_listing(session: AsyncSession, users, listing) -> None:
    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 10),
        endDate=date(2026, 5, 12),
        guestsCount=2,
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).create(guest=users["owner"], payload=payload)

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_only_owner_can_confirm_booking(session: AsyncSession, users, listing) -> None:
    booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).confirm(
            owner=users["other"],
            booking_id=booking.id,
            payload=BookingStatusUpdate(ownerComment="ok"),
        )

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_confirm_rejects_inclusive_confirmed_overlap(
    session: AsyncSession,
    users,
    listing,
) -> None:
    await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 5),
        status=BookingStatus.CONFIRMED,
    )
    pending = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 5),
        end_date=date(2026, 5, 7),
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).confirm(
            owner=users["owner"],
            booking_id=pending.id,
            payload=BookingStatusUpdate(ownerComment="ok"),
        )

    assert exc.value.status_code == status.HTTP_409_CONFLICT


async def test_confirm_auto_rejects_overlapping_pending_requests(
    session: AsyncSession,
    users,
    listing,
) -> None:
    booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
    )
    overlapping = await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 5, 12),
        end_date=date(2026, 5, 14),
    )

    confirmed = await BookingService(session).confirm(
        owner=users["owner"],
        booking_id=booking.id,
        payload=BookingStatusUpdate(ownerComment="confirmed"),
    )

    refreshed_overlap = await session.get(Booking, overlapping.id)
    notifications = list(await session.scalars(select(Notification)))

    assert confirmed.status == BookingStatus.CONFIRMED.value
    assert refreshed_overlap is not None
    assert refreshed_overlap.status == BookingStatus.REJECTED.value
    assert refreshed_overlap.owner_comment == AUTO_REJECT_COMMENT
    assert {notification.type for notification in notifications} == {
        NotificationType.BOOKING_CONFIRMED.value,
        NotificationType.BOOKING_REJECTED.value,
    }


async def test_terminal_status_cannot_be_confirmed(session: AsyncSession, users, listing) -> None:
    booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
        status=BookingStatus.REJECTED,
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).confirm(
            owner=users["owner"],
            booking_id=booking.id,
            payload=BookingStatusUpdate(ownerComment="late confirm"),
        )

    assert exc.value.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.parametrize(
    ("method_name", "payload"),
    [
        ("reject", BookingStatusUpdate(ownerComment="no")),
        ("cancel_by_owner", BookingStatusUpdate(cancelReason="changed")),
    ],
)
async def test_only_owner_can_change_incoming_booking_status(
    session: AsyncSession,
    users,
    listing,
    method_name: str,
    payload: BookingStatusUpdate,
) -> None:
    booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
    )

    method = getattr(BookingService(session), method_name)
    with pytest.raises(HTTPException) as exc:
        await method(
            owner=users["other"],
            booking_id=booking.id,
            payload=payload,
        )

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_only_guest_can_cancel_by_user(session: AsyncSession, users, listing) -> None:
    booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
    )

    with pytest.raises(HTTPException) as exc:
        await BookingService(session).cancel_by_user(
            guest=users["other"],
            booking_id=booking.id,
            payload=BookingStatusUpdate(cancelReason="changed"),
        )

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_create_booking_creates_owner_notification(
    session: AsyncSession,
    users,
    listing,
) -> None:
    payload = BookingCreate(
        listingId=listing.id,
        startDate=date(2026, 5, 10),
        endDate=date(2026, 5, 12),
        guestsCount=2,
        guestComment="Need early check-in",
    )

    booking = await BookingService(session).create(guest=users["guest"], payload=payload)
    notifications = list(await session.scalars(select(Notification)))

    assert len(notifications) == 1
    notification = notifications[0]
    assert notification.type == NotificationType.BOOKING_REQUESTED.value
    assert notification.recipient_user_id == users["owner"].id
    assert notification.actor_user_id == users["guest"].id
    assert notification.listing_id == listing.id
    assert notification.booking_id == booking.id


async def test_booking_status_actions_create_notifications(
    session: AsyncSession,
    users,
    listing,
) -> None:
    confirmed_booking = await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 10),
        end_date=date(2026, 5, 12),
    )
    rejected_booking = await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 5, 20),
        end_date=date(2026, 5, 22),
    )
    canceled_booking = await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 6, 1),
        end_date=date(2026, 6, 3),
        status=BookingStatus.CONFIRMED,
    )

    await BookingService(session).confirm(
        owner=users["owner"],
        booking_id=confirmed_booking.id,
        payload=BookingStatusUpdate(ownerComment="welcome"),
    )
    await BookingService(session).reject(
        owner=users["owner"],
        booking_id=rejected_booking.id,
        payload=BookingStatusUpdate(ownerComment="not available"),
    )
    await BookingService(session).cancel_by_user(
        guest=users["other"],
        booking_id=canceled_booking.id,
        payload=BookingStatusUpdate(cancelReason="plans changed"),
    )

    notification_types = list(await session.scalars(select(Notification.type)))

    assert NotificationType.BOOKING_CONFIRMED.value in notification_types
    assert NotificationType.BOOKING_REJECTED.value in notification_types
    assert NotificationType.BOOKING_CANCELED_BY_USER.value in notification_types
