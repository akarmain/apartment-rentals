from __future__ import annotations

import asyncio
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.models import (
    Booking,
    BookingStatus,
    Listing,
    ListingAmenity,
    ListingImage,
    Notification,
    NotificationType,
    User,
)


@dataclass(frozen=True)
class SeedSummary:
    users: int
    listings: int
    bookings: int
    notifications: int


USERS = [
    {
        "account_key": "new_0",
        "display_name": "New Guest 0",
        "email": "new_0@example.test",
        "phone": "+7 900 000-00-00",
        "avatar_url": None,
    },
    {
        "account_key": "new_1",
        "display_name": "New Guest 1",
        "email": "new_1@example.test",
        "phone": "+7 900 000-00-01",
        "avatar_url": None,
    },
    {
        "account_key": "data_0",
        "display_name": "Demo Owner 0",
        "email": "data_0@example.test",
        "phone": "+7 900 100-10-00",
        "avatar_url": None,
    },
    {
        "account_key": "data_1",
        "display_name": "Demo Owner 1",
        "email": "data_1@example.test",
        "phone": "+7 900 100-10-01",
        "avatar_url": None,
    },
]

LISTINGS = [
    {
        "owner": "data_0",
        "title": "Svetlaya kvartira u metro Taganskaya",
        "description": "Two-room apartment with a quiet bedroom, workspace and fast metro access.",
        "price_per_night": Decimal("4200.00"),
        "max_guests": 3,
        "country": "Russia",
        "city": "Moscow",
        "district": "Tagansky",
        "address_line": "Goncharnaya street, 12",
        "location_label": "Moscow, Tagansky district",
        "latitude": Decimal("55.741500"),
        "longitude": Decimal("37.653600"),
        "contact_name": "Demo Owner 0",
        "contact_phone": "+7 900 100-10-00",
        "contact_email": "data_0@example.test",
        "is_active": True,
        "amenities": ["Wi-Fi", "Kitchen", "Washer", "Workspace"],
        "images": [
            {
                "image_url": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267",
                "s3_key": "seed/listings/taganskaya/cover.jpg",
                "sort_order": 0,
                "is_cover": True,
            },
            {
                "image_url": "https://images.unsplash.com/photo-1560448204-603b3fc33ddc",
                "s3_key": "seed/listings/taganskaya/living-room.jpg",
                "sort_order": 1,
                "is_cover": False,
            },
        ],
    },
    {
        "owner": "data_0",
        "title": "Semeynye apartamenty v centre Kazani",
        "description": "Spacious apartment for family trips near parks, cafes and the city center.",
        "price_per_night": Decimal("5600.00"),
        "max_guests": 5,
        "country": "Russia",
        "city": "Kazan",
        "district": "Center",
        "address_line": "Bauman street, 41",
        "location_label": "Kazan, city center",
        "latitude": Decimal("55.790800"),
        "longitude": Decimal("49.114400"),
        "contact_name": "Demo Owner 0",
        "contact_phone": "+7 900 100-10-00",
        "contact_email": "data_0@example.test",
        "is_active": True,
        "amenities": ["Wi-Fi", "Parking", "Baby bed", "Air conditioner"],
        "images": [
            {
                "image_url": "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2",
                "s3_key": "seed/listings/kazan-family/cover.jpg",
                "sort_order": 0,
                "is_cover": True,
            }
        ],
    },
    {
        "owner": "data_1",
        "title": "Tikhaya studiya na Petrogradskoy storone",
        "description": "Compact studio for two guests with a calm yard and walkable restaurants nearby.",
        "price_per_night": Decimal("3700.00"),
        "max_guests": 2,
        "country": "Russia",
        "city": "Saint Petersburg",
        "district": "Petrogradsky",
        "address_line": "Bolshoy prospekt P.S., 58",
        "location_label": "Saint Petersburg, Petrogradsky district",
        "latitude": Decimal("59.966300"),
        "longitude": Decimal("30.310500"),
        "contact_name": "Demo Owner 1",
        "contact_phone": "+7 900 100-10-01",
        "contact_email": "data_1@example.test",
        "is_active": True,
        "amenities": ["Wi-Fi", "Kitchen", "Self check-in"],
        "images": [
            {
                "image_url": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85",
                "s3_key": "seed/listings/petrogradka-studio/cover.jpg",
                "sort_order": 0,
                "is_cover": True,
            }
        ],
    },
    {
        "owner": "data_1",
        "title": "Kvartira u Kremlia dlya komandirovki",
        "description": "Neat one-bedroom apartment with a desk and quick access to business districts.",
        "price_per_night": Decimal("4900.00"),
        "max_guests": 4,
        "country": "Russia",
        "city": "Nizhny Novgorod",
        "district": "Nizhegorodsky",
        "address_line": "Rozhdestvenskaya street, 20",
        "location_label": "Nizhny Novgorod, Kremlin area",
        "latitude": Decimal("56.328700"),
        "longitude": Decimal("44.002000"),
        "contact_name": "Demo Owner 1",
        "contact_phone": "+7 900 100-10-01",
        "contact_email": "data_1@example.test",
        "is_active": True,
        "amenities": ["Wi-Fi", "Workspace", "Elevator", "Washer"],
        "images": [
            {
                "image_url": "https://images.unsplash.com/photo-1560449752-5dc759f23f98",
                "s3_key": "seed/listings/nn-business/cover.jpg",
                "sort_order": 0,
                "is_cover": True,
            }
        ],
    },
]

BOOKINGS = [
    {
        "listing_title": "Svetlaya kvartira u metro Taganskaya",
        "guest": "data_1",
        "start_date": date(2026, 5, 10),
        "end_date": date(2026, 5, 14),
        "guests_count": 2,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Late evening arrival.",
        "owner_comment": "Confirmed, keys will be in the lockbox.",
        "cancel_reason": None,
        "decided_at": datetime(2026, 4, 12, 11, 30, tzinfo=UTC),
        "canceled_at": None,
    },
    {
        "listing_title": "Semeynye apartamenty v centre Kazani",
        "guest": "new_0",
        "start_date": date(2026, 6, 1),
        "end_date": date(2026, 6, 4),
        "guests_count": 4,
        "status": BookingStatus.PENDING,
        "guest_comment": "Travelling with a child.",
        "owner_comment": None,
        "cancel_reason": None,
        "decided_at": None,
        "canceled_at": None,
    },
    {
        "listing_title": "Tikhaya studiya na Petrogradskoy storone",
        "guest": "data_0",
        "start_date": date(2026, 6, 10),
        "end_date": date(2026, 6, 12),
        "guests_count": 2,
        "status": BookingStatus.REJECTED,
        "guest_comment": "Need early check-in.",
        "owner_comment": "Early check-in is not available for these dates.",
        "cancel_reason": None,
        "decided_at": datetime(2026, 4, 13, 9, 10, tzinfo=UTC),
        "canceled_at": None,
    },
    {
        "listing_title": "Kvartira u Kremlia dlya komandirovki",
        "guest": "new_1",
        "start_date": date(2026, 7, 3),
        "end_date": date(2026, 7, 7),
        "guests_count": 1,
        "status": BookingStatus.CANCELED_BY_OWNER,
        "guest_comment": "Business trip.",
        "owner_comment": "Maintenance work was scheduled.",
        "cancel_reason": "Maintenance work",
        "decided_at": datetime(2026, 4, 14, 15, 0, tzinfo=UTC),
        "canceled_at": datetime(2026, 4, 15, 8, 0, tzinfo=UTC),
    },
    {
        "listing_title": "Tikhaya studiya na Petrogradskoy storone",
        "guest": "new_0",
        "start_date": date(2026, 8, 20),
        "end_date": date(2026, 8, 22),
        "guests_count": 2,
        "status": BookingStatus.CANCELED_BY_USER,
        "guest_comment": "Weekend stay.",
        "owner_comment": None,
        "cancel_reason": "Plans changed",
        "decided_at": None,
        "canceled_at": datetime(2026, 4, 16, 12, 0, tzinfo=UTC),
    },
]

NOTIFICATION_BY_STATUS = {
    BookingStatus.PENDING: (
        NotificationType.BOOKING_REQUESTED,
        "New booking request",
        "A guest sent a booking request.",
        "owner",
    ),
    BookingStatus.CONFIRMED: (
        NotificationType.BOOKING_CONFIRMED,
        "Booking confirmed",
        "The owner confirmed the booking.",
        "guest",
    ),
    BookingStatus.REJECTED: (
        NotificationType.BOOKING_REJECTED,
        "Booking rejected",
        "The owner rejected the booking.",
        "guest",
    ),
    BookingStatus.CANCELED_BY_OWNER: (
        NotificationType.BOOKING_CANCELED_BY_OWNER,
        "Booking canceled by owner",
        "The owner canceled the booking.",
        "guest",
    ),
    BookingStatus.CANCELED_BY_USER: (
        NotificationType.BOOKING_CANCELED_BY_USER,
        "Booking canceled by guest",
        "The guest canceled the booking.",
        "owner",
    ),
}


async def upsert_user(session: AsyncSession, payload: dict[str, object]) -> User:
    statement = select(User).where(User.account_key == payload["account_key"])
    user = await session.scalar(statement)

    if user is None:
        user = User(**payload)
        session.add(user)
    else:
        for key, value in payload.items():
            setattr(user, key, value)

    await session.flush()
    return user


async def upsert_listing(
    session: AsyncSession,
    *,
    owner: User,
    payload: dict[str, object],
) -> Listing:
    statement = select(Listing).where(
        Listing.owner_id == owner.id,
        Listing.title == payload["title"],
    )
    listing = await session.scalar(statement)

    listing_values = {
        key: value for key, value in payload.items() if key not in {"owner", "images", "amenities"}
    }
    listing_values["owner_id"] = owner.id

    if listing is None:
        listing = Listing(**listing_values)
        session.add(listing)
    else:
        for key, value in listing_values.items():
            setattr(listing, key, value)

    await session.flush()
    await upsert_listing_images(session, listing=listing, images=payload["images"])
    await upsert_listing_amenities(session, listing=listing, amenities=payload["amenities"])
    return listing


async def upsert_listing_images(
    session: AsyncSession,
    *,
    listing: Listing,
    images: Iterable[dict[str, object]],
) -> None:
    for image_payload in images:
        statement = select(ListingImage).where(ListingImage.s3_key == image_payload["s3_key"])
        image = await session.scalar(statement)
        image_values = dict(image_payload)
        image_values["listing_id"] = listing.id

        if image is None:
            session.add(ListingImage(**image_values))
        else:
            for key, value in image_values.items():
                setattr(image, key, value)

    await session.flush()


async def upsert_listing_amenities(
    session: AsyncSession,
    *,
    listing: Listing,
    amenities: Iterable[str],
) -> None:
    for amenity_name in amenities:
        statement = select(ListingAmenity).where(
            ListingAmenity.listing_id == listing.id,
            ListingAmenity.amenity_name == amenity_name,
        )
        amenity = await session.scalar(statement)

        if amenity is None:
            session.add(ListingAmenity(listing_id=listing.id, amenity_name=amenity_name))

    await session.flush()


async def upsert_booking(
    session: AsyncSession,
    *,
    listing: Listing,
    guest: User,
    payload: dict[str, object],
) -> Booking:
    statement = select(Booking).where(
        Booking.listing_id == listing.id,
        Booking.guest_user_id == guest.id,
        Booking.start_date == payload["start_date"],
        Booking.end_date == payload["end_date"],
    )
    booking = await session.scalar(statement)

    booking_values = {
        key: (value.value if isinstance(value, BookingStatus) else value)
        for key, value in payload.items()
        if key not in {"listing_title", "guest"}
    }
    booking_values["listing_id"] = listing.id
    booking_values["guest_user_id"] = guest.id

    if booking is None:
        booking = Booking(**booking_values)
        session.add(booking)
    else:
        for key, value in booking_values.items():
            setattr(booking, key, value)

    await session.flush()
    return booking


async def upsert_notification(
    session: AsyncSession,
    *,
    booking: Booking,
    owner: User,
    guest: User,
    status: BookingStatus,
) -> Notification:
    notification_type, title, body, recipient_role = NOTIFICATION_BY_STATUS[status]
    recipient = owner if recipient_role == "owner" else guest
    actor = guest if recipient_role == "owner" else owner

    statement = select(Notification).where(
        Notification.booking_id == booking.id,
        Notification.recipient_user_id == recipient.id,
        Notification.type == notification_type.value,
    )
    notification = await session.scalar(statement)

    notification_values = {
        "recipient_user_id": recipient.id,
        "actor_user_id": actor.id,
        "listing_id": booking.listing_id,
        "booking_id": booking.id,
        "type": notification_type.value,
        "title": title,
        "body": body,
        "is_read": status in {BookingStatus.REJECTED, BookingStatus.CANCELED_BY_USER},
        "read_at": datetime(2026, 4, 17, 10, 0, tzinfo=UTC)
        if status in {BookingStatus.REJECTED, BookingStatus.CANCELED_BY_USER}
        else None,
    }

    if notification is None:
        notification = Notification(**notification_values)
        session.add(notification)
    else:
        for key, value in notification_values.items():
            setattr(notification, key, value)

    await session.flush()
    return notification


async def seed(session: AsyncSession) -> SeedSummary:
    users_by_key = {
        user.account_key: user
        for user in [await upsert_user(session, user_payload) for user_payload in USERS]
    }

    listings_by_title: dict[str, Listing] = {}
    owners_by_listing_title: dict[str, User] = {}
    for listing_payload in LISTINGS:
        owner = users_by_key[str(listing_payload["owner"])]
        listing = await upsert_listing(session, owner=owner, payload=listing_payload)
        listings_by_title[listing.title] = listing
        owners_by_listing_title[listing.title] = owner

    bookings: list[Booking] = []
    for booking_payload in BOOKINGS:
        listing = listings_by_title[str(booking_payload["listing_title"])]
        owner = owners_by_listing_title[listing.title]
        guest = users_by_key[str(booking_payload["guest"])]
        status_value = booking_payload["status"]
        status = (
            status_value if isinstance(status_value, BookingStatus) else BookingStatus(status_value)
        )
        booking = await upsert_booking(
            session,
            listing=listing,
            guest=guest,
            payload=booking_payload,
        )
        bookings.append(booking)
        await upsert_notification(
            session,
            booking=booking,
            owner=owner,
            guest=guest,
            status=status,
        )

    await session.commit()
    return SeedSummary(
        users=len(users_by_key),
        listings=len(listings_by_title),
        bookings=len(bookings),
        notifications=len(bookings),
    )


async def main() -> None:
    async with AsyncSessionLocal() as session:
        summary = await seed(session)

    print(
        "Seed complete: "
        f"{summary.users} users, "
        f"{summary.listings} listings, "
        f"{summary.bookings} bookings, "
        f"{summary.notifications} notifications."
    )


if __name__ == "__main__":
    asyncio.run(main())
