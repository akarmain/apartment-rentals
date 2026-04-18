from datetime import date
from decimal import Decimal

import pytest
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import BookingStatus
from app.schemas import ListingUpdate
from app.services import ListingService
from tests.conftest import create_booking, create_listing


async def test_only_owner_can_update_listing(session: AsyncSession, users, listing) -> None:
    with pytest.raises(HTTPException) as exc:
        await ListingService(session).update(
            user=users["guest"],
            listing_id=listing.id,
            payload=ListingUpdate(pricePerNight=Decimal("120.00")),
        )

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_only_owner_can_deactivate_listing(session: AsyncSession, users, listing) -> None:
    with pytest.raises(HTTPException) as exc:
        await ListingService(session).set_active(
            user=users["guest"],
            listing_id=listing.id,
            is_active=False,
        )

    assert exc.value.status_code == status.HTTP_403_FORBIDDEN


async def test_listing_search_filters_price_guests_and_active_status(
    session: AsyncSession,
    users,
) -> None:
    cheap = await create_listing(
        session,
        owner=users["owner"],
        title="Cheap",
        price_per_night=Decimal("80.00"),
        max_guests=2,
    )
    matching = await create_listing(
        session,
        owner=users["owner"],
        title="Matching",
        price_per_night=Decimal("120.00"),
        max_guests=4,
    )
    expensive = await create_listing(
        session,
        owner=users["owner"],
        title="Expensive",
        price_per_night=Decimal("250.00"),
        max_guests=6,
    )
    inactive = await create_listing(
        session,
        owner=users["owner"],
        title="Inactive",
        price_per_night=Decimal("120.00"),
        max_guests=4,
        is_active=False,
    )

    results = await ListingService(session).search(
        min_price=Decimal("100.00"),
        max_price=Decimal("200.00"),
        guests=3,
    )
    result_ids = {listing.id for listing in results}

    assert matching.id in result_ids
    assert cheap.id not in result_ids
    assert expensive.id not in result_ids
    assert inactive.id not in result_ids


async def test_listing_search_excludes_inclusive_confirmed_booking_conflicts(
    session: AsyncSession,
    users,
) -> None:
    booked = await create_listing(session, owner=users["owner"], title="Booked")
    available = await create_listing(session, owner=users["owner"], title="Available")
    pending_only = await create_listing(session, owner=users["owner"], title="Pending only")
    await create_booking(
        session,
        listing=booked,
        guest=users["guest"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 5),
        status=BookingStatus.CONFIRMED,
    )
    await create_booking(
        session,
        listing=pending_only,
        guest=users["guest"],
        start_date=date(2026, 5, 5),
        end_date=date(2026, 5, 7),
        status=BookingStatus.PENDING,
    )

    results = await ListingService(session).search(
        date_from=date(2026, 5, 5),
        date_to=date(2026, 5, 7),
    )
    result_ids = {listing.id for listing in results}

    assert booked.id not in result_ids
    assert available.id in result_ids
    assert pending_only.id in result_ids


async def test_listing_detail_exposes_confirmed_unavailable_ranges(
    session: AsyncSession,
    users,
) -> None:
    listing = await create_listing(session, owner=users["owner"], title="Calendar listing")
    await create_booking(
        session,
        listing=listing,
        guest=users["guest"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 5),
        status=BookingStatus.CONFIRMED,
    )
    await create_booking(
        session,
        listing=listing,
        guest=users["other"],
        start_date=date(2026, 6, 1),
        end_date=date(2026, 6, 3),
        status=BookingStatus.PENDING,
    )

    result = await ListingService(session).get(listing.id)

    assert result.unavailable_ranges == [
        {
            "start_date": date(2026, 5, 1),
            "end_date": date(2026, 5, 5),
        }
    ]


async def test_listing_search_filters_by_radius(session: AsyncSession, users) -> None:
    near = await create_listing(
        session,
        owner=users["owner"],
        title="Near Moscow",
        latitude=Decimal("55.755800"),
        longitude=Decimal("37.617300"),
    )
    far = await create_listing(
        session,
        owner=users["owner"],
        title="Far Saint Petersburg",
        latitude=Decimal("59.938600"),
        longitude=Decimal("30.314100"),
    )
    without_coordinates = await create_listing(
        session,
        owner=users["owner"],
        title="No coordinates",
        latitude=None,
        longitude=None,
    )

    results = await ListingService(session).search(
        lat=Decimal("55.755800"),
        lng=Decimal("37.617300"),
        radius_km=Decimal("10"),
    )
    result_ids = {listing.id for listing in results}

    assert near.id in result_ids
    assert far.id not in result_ids
    assert without_coordinates.id not in result_ids


async def test_listing_search_requires_complete_valid_date_range(session: AsyncSession) -> None:
    with pytest.raises(HTTPException) as missing_pair:
        await ListingService(session).search(date_from=date(2026, 5, 1))
    with pytest.raises(HTTPException) as inverted_range:
        await ListingService(session).search(
            date_from=date(2026, 5, 2),
            date_to=date(2026, 5, 1),
        )

    assert missing_pair.value.status_code == status.HTTP_400_BAD_REQUEST
    assert inverted_range.value.status_code == status.HTTP_400_BAD_REQUEST
