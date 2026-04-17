from datetime import date

import pytest
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Booking, BookingStatus, Notification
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
    assert len(notifications) == 2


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
