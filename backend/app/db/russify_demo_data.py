from __future__ import annotations

import asyncio
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.models import (
    Booking,
    BookingStatus,
    Listing,
    ListingAmenity,
    Notification,
    NotificationType,
    User,
)


USERS_RU = {
    "new_0": {
        "display_name": "Алексей Новиков",
        "email": "alexey.novikov@example.test",
        "phone": "+7 916 204-18-55",
    },
    "new_1": {
        "display_name": "Мария Соколова",
        "email": "maria.sokolova@example.test",
        "phone": "+7 925 317-42-09",
    },
    "data_0": {
        "display_name": "Ирина Кузнецова",
        "email": "irina.kuznetsova@example.test",
        "phone": "+7 903 742-16-38",
    },
    "data_1": {
        "display_name": "Дмитрий Орлов",
        "email": "dmitry.orlov@example.test",
        "phone": "+7 909 186-73-24",
    },
}

LISTINGS_RU: dict[str, dict[str, Any]] = {
    "Svetlaya kvartira u metro Taganskaya": {
        "title": "Светлая квартира у метро Таганская",
        "description": (
            "Двухкомнатная квартира в тихом дворе недалеко от Таганской площади. Есть отдельная "
            "спальня, гостиная с диваном, рабочее место, быстрый Wi-Fi и полностью оборудованная "
            "кухня. До метро 7 минут пешком, рядом кафе, аптека и продуктовый магазин."
        ),
        "price_per_night": Decimal("5200.00"),
        "max_guests": 3,
        "country": "Россия",
        "city": "Москва",
        "district": "Таганский",
        "address_line": "Гончарная улица, 12",
        "location_label": "Москва, Таганский район",
        "latitude": Decimal("55.741500"),
        "longitude": Decimal("37.653600"),
        "contact_name": "Ирина Кузнецова",
        "contact_phone": "+7 903 742-16-38",
        "contact_email": "irina.kuznetsova@example.test",
        "amenities": ["Wi-Fi", "Кухня", "Стиральная машина", "Рабочее место"],
    },
    "Semeynye apartamenty v centre Kazani": {
        "title": "Семейные апартаменты в центре Казани",
        "description": (
            "Просторная квартира для семьи или небольшой компании в центре Казани. Удобная "
            "планировка, отдельная спальня, раскладной диван, детский стул и парковка во дворе. "
            "До улицы Баумана несколько минут пешком."
        ),
        "price_per_night": Decimal("5600.00"),
        "max_guests": 5,
        "country": "Россия",
        "city": "Казань",
        "district": "Вахитовский",
        "address_line": "улица Баумана, 41",
        "location_label": "Казань, центр",
        "latitude": Decimal("55.790800"),
        "longitude": Decimal("49.114400"),
        "contact_name": "Ирина Кузнецова",
        "contact_phone": "+7 903 742-16-38",
        "contact_email": "irina.kuznetsova@example.test",
        "amenities": ["Wi-Fi", "Парковка", "Детская кроватка", "Кондиционер"],
    },
    "Tikhaya studiya na Petrogradskoy storone": {
        "title": "Тихая студия на Петроградской стороне",
        "description": (
            "Компактная студия для двух гостей в спокойном дворе. В квартире свежий ремонт, "
            "кухонная зона, плотные шторы и самостоятельное заселение. Рядом кафе, набережная и "
            "несколько остановок общественного транспорта."
        ),
        "price_per_night": Decimal("3900.00"),
        "max_guests": 2,
        "country": "Россия",
        "city": "Санкт-Петербург",
        "district": "Петроградский",
        "address_line": "Большой проспект П.С., 58",
        "location_label": "Санкт-Петербург, Петроградская сторона",
        "latitude": Decimal("59.966300"),
        "longitude": Decimal("30.310500"),
        "contact_name": "Дмитрий Орлов",
        "contact_phone": "+7 909 186-73-24",
        "contact_email": "dmitry.orlov@example.test",
        "amenities": ["Wi-Fi", "Кухня", "Самостоятельный заезд"],
    },
    "Kvartira u Kremlia dlya komandirovki": {
        "title": "Квартира у Кремля для командировки",
        "description": (
            "Аккуратная однокомнатная квартира с рабочим столом и быстрым интернетом. Удобна для "
            "деловых поездок: рядом центр, кафе для завтрака и набережная. Заселение возможно "
            "вечером по предварительной договоренности."
        ),
        "price_per_night": Decimal("4900.00"),
        "max_guests": 4,
        "country": "Россия",
        "city": "Нижний Новгород",
        "district": "Нижегородский",
        "address_line": "Рождественская улица, 20",
        "location_label": "Нижний Новгород, район Кремля",
        "latitude": Decimal("56.328700"),
        "longitude": Decimal("44.002000"),
        "contact_name": "Дмитрий Орлов",
        "contact_phone": "+7 909 186-73-24",
        "contact_email": "dmitry.orlov@example.test",
        "amenities": ["Wi-Fi", "Рабочее место", "Лифт", "Стиральная машина"],
    },
    "пельмень 2": {
        "title": "Студия у станции Мытищи для короткой поездки",
        "description": (
            "Небольшая чистая студия в новом доме рядом со станцией Мытищи. Есть двуспальный "
            "диван, кухня, стиральная машина и все необходимое для короткого проживания. До "
            "электрички 10 минут пешком."
        ),
        "price_per_night": Decimal("2400.00"),
        "max_guests": 2,
        "country": "Россия",
        "city": "Мытищи",
        "district": "Центральный",
        "address_line": "Новомытищинский проспект, 36к2",
        "location_label": "Мытищи, центр",
        "latitude": Decimal("55.913345"),
        "longitude": Decimal("37.733154"),
        "contact_name": "Мария Соколова",
        "contact_phone": "+7 925 317-42-09",
        "contact_email": "maria.sokolova@example.test",
        "amenities": ["Wi-Fi", "Кухня", "Стиральная машина", "Лифт"],
    },
}

BOOKINGS_RU = [
    {
        "listing": "Светлая квартира у метро Таганская",
        "guest": "data_1",
        "start_date": date(2026, 2, 6),
        "end_date": date(2026, 2, 9),
        "guests_count": 2,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Приезжаем на выходные, будем после 21:00.",
        "owner_comment": "Подтверждаю. Инструкцию по заселению отправлю в день заезда.",
    },
    {
        "listing": "Светлая квартира у метро Таганская",
        "guest": "new_0",
        "start_date": date(2026, 3, 12),
        "end_date": date(2026, 3, 16),
        "guests_count": 1,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Командировка, нужен стабильный интернет.",
        "owner_comment": "Интернет работает стабильно, чек подготовлю.",
    },
    {
        "listing": "Семейные апартаменты в центре Казани",
        "guest": "new_1",
        "start_date": date(2026, 3, 20),
        "end_date": date(2026, 3, 24),
        "guests_count": 4,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Будем с ребенком, нужна детская кроватка.",
        "owner_comment": "Кроватку поставлю заранее.",
    },
    {
        "listing": "Тихая студия на Петроградской стороне",
        "guest": "data_0",
        "start_date": date(2026, 2, 18),
        "end_date": date(2026, 2, 21),
        "guests_count": 2,
        "status": BookingStatus.REJECTED,
        "guest_comment": "Хотели бы ранний заезд около 9 утра.",
        "owner_comment": "На эти даты ранний заезд невозможен из-за уборки.",
    },
    {
        "listing": "Квартира у Кремля для командировки",
        "guest": "new_1",
        "start_date": date(2026, 1, 27),
        "end_date": date(2026, 1, 30),
        "guests_count": 1,
        "status": BookingStatus.CANCELED_BY_OWNER,
        "guest_comment": "Деловая поездка, нужен поздний выезд.",
        "owner_comment": "Пришлось отменить из-за срочного ремонта сантехники.",
        "cancel_reason": "Срочный ремонт сантехники",
    },
    {
        "listing": "Комната у метро Алексеевская с рабочим местом",
        "guest": "new_0",
        "start_date": date(2026, 2, 3),
        "end_date": date(2026, 2, 7),
        "guests_count": 1,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Нужна комната на время учебного модуля.",
        "owner_comment": "Подтверждаю, заселение после 14:00.",
    },
    {
        "listing": "Комната в новостройке у Сигнального проезда",
        "guest": "new_1",
        "start_date": date(2026, 3, 4),
        "end_date": date(2026, 3, 10),
        "guests_count": 2,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Приезжаем на выставку, нужен чек.",
        "owner_comment": "Чек подготовлю, заселение бесконтактное.",
    },
    {
        "listing": "Просторная комната на улице Академика Королева",
        "guest": "data_0",
        "start_date": date(2026, 3, 15),
        "end_date": date(2026, 3, 18),
        "guests_count": 1,
        "status": BookingStatus.CANCELED_BY_USER,
        "guest_comment": "Планировал остановиться рядом с ВДНХ.",
        "cancel_reason": "Перенесли даты поездки",
    },
    {
        "listing": "Комната на Чистопрудном бульваре",
        "guest": "new_0",
        "start_date": date(2026, 1, 15),
        "end_date": date(2026, 1, 19),
        "guests_count": 2,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Хотим гулять по центру, приедем без машины.",
        "owner_comment": "Отлично, метро рядом, парковка не понадобится.",
    },
    {
        "listing": "Комната у Краснопресненской на Конюшковской",
        "guest": "new_1",
        "start_date": date(2026, 2, 25),
        "end_date": date(2026, 2, 28),
        "guests_count": 1,
        "status": BookingStatus.REJECTED,
        "guest_comment": "Нужен поздний выезд в 18:00.",
        "owner_comment": "Поздний выезд невозможен, в этот день следующий гость.",
    },
    {
        "listing": "Тихая комната рядом с метро Белорусская",
        "guest": "data_0",
        "start_date": date(2026, 4, 2),
        "end_date": date(2026, 4, 5),
        "guests_count": 2,
        "status": BookingStatus.CONFIRMED,
        "guest_comment": "Нужна тихая комната рядом с Белорусским вокзалом.",
        "owner_comment": "Подтверждаю, окна выходят во двор.",
    },
]

NOTIFICATIONS_RU = {
    BookingStatus.PENDING: (
        NotificationType.BOOKING_REQUESTED,
        "Новая заявка на бронирование",
        "Гость отправил заявку на бронирование.",
        "owner",
    ),
    BookingStatus.CONFIRMED: (
        NotificationType.BOOKING_CONFIRMED,
        "Бронирование подтверждено",
        "Владелец подтвердил бронирование.",
        "guest",
    ),
    BookingStatus.REJECTED: (
        NotificationType.BOOKING_REJECTED,
        "Заявка отклонена",
        "Владелец отклонил заявку на бронирование.",
        "guest",
    ),
    BookingStatus.CANCELED_BY_OWNER: (
        NotificationType.BOOKING_CANCELED_BY_OWNER,
        "Бронирование отменено владельцем",
        "Владелец отменил бронирование.",
        "guest",
    ),
    BookingStatus.CANCELED_BY_USER: (
        NotificationType.BOOKING_CANCELED_BY_USER,
        "Бронирование отменено гостем",
        "Гость отменил бронирование.",
        "owner",
    ),
}


async def main() -> None:
    async with AsyncSessionLocal() as session:
        users = await update_users(session)
        await update_listings(session)
        listings = await load_listings_by_title(session)
        await upsert_bookings(session, users=users, listings=listings)
        await translate_existing_bookings_and_notifications(session, users=users)
        await session.commit()

    print("Demo data rewritten in Russian with realistic past bookings.")


async def update_users(session: AsyncSession) -> dict[str, User]:
    users: dict[str, User] = {}
    for account_key, values in USERS_RU.items():
        user = await session.scalar(select(User).where(User.account_key == account_key))
        if user is None:
            user = User(account_key=account_key, avatar_url=None, **values)
            session.add(user)
        else:
            for key, value in values.items():
                setattr(user, key, value)
        users[account_key] = user
    await session.flush()
    return users


async def update_listings(session: AsyncSession) -> None:
    for old_title, values in LISTINGS_RU.items():
        listing = await session.scalar(select(Listing).where(Listing.title == old_title))
        if listing is None:
            continue
        amenities = values.pop("amenities")
        for key, value in values.items():
            setattr(listing, key, value)
        await session.flush()
        await replace_amenities(session, listing=listing, amenities=amenities)
        values["amenities"] = amenities


async def replace_amenities(
    session: AsyncSession,
    *,
    listing: Listing,
    amenities: list[str],
) -> None:
    existing = (
        await session.scalars(select(ListingAmenity).where(ListingAmenity.listing_id == listing.id))
    ).all()
    by_name = {amenity.amenity_name: amenity for amenity in existing}
    desired = set(amenities)
    for amenity in existing:
        if amenity.amenity_name not in desired:
            await session.delete(amenity)
    for amenity_name in amenities:
        if amenity_name not in by_name:
            session.add(ListingAmenity(listing_id=listing.id, amenity_name=amenity_name))
    await session.flush()


async def load_listings_by_title(session: AsyncSession) -> dict[str, Listing]:
    listings = (await session.scalars(select(Listing))).all()
    return {listing.title: listing for listing in listings}


async def upsert_bookings(
    session: AsyncSession,
    *,
    users: dict[str, User],
    listings: dict[str, Listing],
) -> None:
    for payload in BOOKINGS_RU:
        listing = listings[payload["listing"]]
        guest = users[payload["guest"]]
        booking = await session.scalar(
            select(Booking).where(
                Booking.listing_id == listing.id,
                Booking.guest_user_id == guest.id,
                Booking.start_date == payload["start_date"],
                Booking.end_date == payload["end_date"],
            )
        )
        status = payload["status"]
        values = {
            "listing_id": listing.id,
            "guest_user_id": guest.id,
            "start_date": payload["start_date"],
            "end_date": payload["end_date"],
            "guests_count": payload["guests_count"],
            "status": status.value,
            "guest_comment": payload.get("guest_comment"),
            "owner_comment": payload.get("owner_comment"),
            "cancel_reason": payload.get("cancel_reason"),
            "decided_at": decision_time(status),
            "canceled_at": cancel_time(status),
        }
        if booking is None:
            booking = Booking(**values)
            session.add(booking)
        else:
            for key, value in values.items():
                setattr(booking, key, value)
        await session.flush()
        await upsert_notification(session, booking=booking, owner=listing.owner, guest=guest)


async def translate_existing_bookings_and_notifications(
    session: AsyncSession,
    *,
    users: dict[str, User],
) -> None:
    replacements = [
        ("Late evening arrival.", "Приедем поздно вечером."),
        ("Confirmed, keys will be in the lockbox.", "Подтверждаю, ключи будут в мини-сейфе."),
        ("Travelling with a child.", "Путешествуем с ребенком."),
        ("Need early check-in.", "Нужен ранний заезд."),
        (
            "Early check-in is not available for these dates.",
            "На эти даты ранний заезд недоступен.",
        ),
        ("Business trip.", "Деловая поездка."),
        ("Maintenance work was scheduled.", "На эти даты назначены ремонтные работы."),
        ("Maintenance work", "Ремонтные работы"),
        ("Weekend stay.", "Поездка на выходные."),
        ("Plans changed", "Планы изменились"),
        ("q23e", "Хотел бы уточнить возможность заселения после 22:00."),
        ("иди ты", "На эти даты уже согласовано другое бронирование."),
        ("пельмень", "Планы изменились, поездку пришлось отменить."),
        ("жду", "Принято, буду ждать следующую заявку."),
    ]
    bookings = (await session.scalars(select(Booking))).all()
    for booking in bookings:
        for old, new in replacements:
            if booking.guest_comment == old:
                booking.guest_comment = new
            if booking.owner_comment == old:
                booking.owner_comment = new
            if booking.cancel_reason == old:
                booking.cancel_reason = new
        if (
            booking.status
            in {
                BookingStatus.CONFIRMED.value,
                BookingStatus.REJECTED.value,
                BookingStatus.CANCELED_BY_OWNER.value,
            }
            and booking.decided_at is None
        ):
            booking.decided_at = decision_time(BookingStatus(booking.status))
        if (
            booking.status
            in {
                BookingStatus.CANCELED_BY_OWNER.value,
                BookingStatus.CANCELED_BY_USER.value,
            }
            and booking.canceled_at is None
        ):
            booking.canceled_at = cancel_time(BookingStatus(booking.status))

    notifications = (await session.scalars(select(Notification))).all()
    for notification in notifications:
        if notification.booking_id:
            booking = await session.get(Booking, notification.booking_id)
            if booking:
                await upsert_notification(
                    session,
                    booking=booking,
                    owner=booking.listing.owner,
                    guest=users_by_id(users)[booking.guest_user_id],
                )


async def upsert_notification(
    session: AsyncSession,
    *,
    booking: Booking,
    owner: User,
    guest: User,
) -> None:
    status = BookingStatus(booking.status)
    notification_type, title, body, recipient_role = NOTIFICATIONS_RU[status]
    recipient = owner if recipient_role == "owner" else guest
    actor = guest if recipient_role == "owner" else owner
    notification = await session.scalar(
        select(Notification).where(
            Notification.booking_id == booking.id,
            Notification.recipient_user_id == recipient.id,
            Notification.type == notification_type.value,
        )
    )
    values = {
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
        session.add(Notification(**values))
    else:
        for key, value in values.items():
            setattr(notification, key, value)
    await session.flush()


def users_by_id(users: dict[str, User]) -> dict[int, User]:
    return {user.id: user for user in users.values()}


def decision_time(status: BookingStatus) -> datetime | None:
    if status in {BookingStatus.PENDING, BookingStatus.CANCELED_BY_USER}:
        return None
    return datetime(2026, 1, 10, 12, 0, tzinfo=UTC)


def cancel_time(status: BookingStatus) -> datetime | None:
    if status in {BookingStatus.CANCELED_BY_OWNER, BookingStatus.CANCELED_BY_USER}:
        return datetime(2026, 1, 11, 12, 0, tzinfo=UTC)
    return None


if __name__ == "__main__":
    asyncio.run(main())
