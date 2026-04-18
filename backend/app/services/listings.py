from datetime import date
from decimal import Decimal
from math import asin, cos, radians, sin, sqrt

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import BookingStatus, Listing, ListingAmenity, ListingImage, User
from app.repositories import ListingRepository
from app.schemas import ListingCreate, ListingUpdate


class ListingService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.listings = ListingRepository(session)

    async def search(
        self,
        *,
        date_from: date | None = None,
        date_to: date | None = None,
        lat: Decimal | None = None,
        lng: Decimal | None = None,
        radius_km: Decimal | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        guests: int | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> list[Listing]:
        if (date_from is None) ^ (date_to is None):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="dateFrom and dateTo must be provided together",
            )
        if date_from is not None and date_to is not None and date_to <= date_from:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="dateTo must be later than dateFrom",
            )

        offset = (page - 1) * limit
        needs_radius_filter = lat is not None and lng is not None and radius_km is not None
        query_limit = 500 if needs_radius_filter else limit
        query_offset = 0 if needs_radius_filter else offset

        listings = await self.listings.search(
            date_from=date_from,
            date_to=date_to,
            min_price=min_price,
            max_price=max_price,
            guests=guests,
            limit=query_limit,
            offset=query_offset,
        )

        if needs_radius_filter:
            listings = [
                listing
                for listing in listings
                if listing.latitude is not None
                and listing.longitude is not None
                and haversine_km(
                    float(lat),
                    float(lng),
                    float(listing.latitude),
                    float(listing.longitude),
                )
                <= float(radius_km)
            ][offset : offset + limit]

        return listings

    async def get(self, listing_id: int) -> Listing:
        listing = await self.listings.get_with_details(listing_id)
        if listing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Listing was not found",
            )
        listing.unavailable_ranges = [
            {
                "start_date": booking.start_date,
                "end_date": booking.end_date,
            }
            for booking in listing.bookings
            if booking.status == BookingStatus.CONFIRMED.value
        ]
        return listing

    async def create(self, *, owner: User, payload: ListingCreate) -> Listing:
        data = payload.model_dump(exclude={"images", "amenities"})
        listing = Listing(owner_id=owner.id, **data)
        listing.images = [ListingImage(**image.model_dump()) for image in payload.images]
        listing.amenities = [
            ListingAmenity(**amenity.model_dump()) for amenity in payload.amenities
        ]

        await self.listings.add(listing)
        await self.session.commit()
        return await self.get(listing.id)

    async def update(self, *, user: User, listing_id: int, payload: ListingUpdate) -> Listing:
        listing = await self.get(listing_id)
        self._ensure_owner(user=user, listing=listing)

        data = payload.model_dump(exclude_unset=True)
        images = data.pop("images", None)
        amenities = data.pop("amenities", None)

        for key, value in data.items():
            setattr(listing, key, value)

        if images is not None:
            listing.images.clear()
            await self.session.flush()
            listing.images = [ListingImage(**image) for image in images]
        if amenities is not None:
            listing.amenities.clear()
            await self.session.flush()
            listing.amenities = [ListingAmenity(**amenity) for amenity in amenities]

        await self.session.flush()
        await self.session.commit()
        return await self.get(listing.id)

    async def set_active(self, *, user: User, listing_id: int, is_active: bool) -> Listing:
        listing = await self.get(listing_id)
        self._ensure_owner(user=user, listing=listing)
        listing.is_active = is_active

        await self.session.flush()
        await self.session.commit()
        return await self.get(listing.id)

    async def list_my(self, *, user: User, limit: int = 100, offset: int = 0) -> list[Listing]:
        return await self.listings.list_by_owner(user.id, limit=limit, offset=offset)

    @staticmethod
    def _ensure_owner(*, user: User, listing: Listing) -> None:
        if listing.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the owner can modify this listing",
            )


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    earth_radius_km = 6371.0
    d_lat = radians(lat2 - lat1)
    d_lng = radians(lng2 - lng1)
    lat1_rad = radians(lat1)
    lat2_rad = radians(lat2)
    value = sin(d_lat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(d_lng / 2) ** 2
    return 2 * earth_radius_km * asin(sqrt(value))
