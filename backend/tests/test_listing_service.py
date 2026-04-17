from decimal import Decimal

import pytest
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas import ListingUpdate
from app.services import ListingService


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
