from __future__ import annotations

import asyncio
import mimetypes
from dataclasses import dataclass
from decimal import Decimal
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.db.seed import upsert_user
from app.db.session import AsyncSessionLocal
from app.models import Listing, ListingAmenity, ListingImage, User

ROOT_DIR = Path(__file__).resolve().parents[3]
DEFAULT_PHOTO_ARCHIVE = Path("/Users/akarmain/Desktop/архив фоток квартир")
S3_PREFIX = "seed/moscow-rooms"


@dataclass(frozen=True)
class MoscowRoomSeedSummary:
    listings: int
    images: int


DATA_1_USER = {
    "account_key": "data_1",
    "display_name": "Demo Owner 1",
    "email": "data_1@example.test",
    "phone": "+7 900 100-10-01",
    "avatar_url": None,
}

ROOM_LISTINGS: list[dict[str, Any]] = [
    {
        "photo_dir": "1",
        "title": "Комната у метро Алексеевская с рабочим местом",
        "description": (
            "Уютная светлая комната в аккуратной квартире для одного гостя. Есть письменный "
            "стол, быстрый Wi-Fi, место для хранения вещей и доступ к общей кухне. До метро "
            "Алексеевская около 8 минут пешком, рядом продуктовые магазины и тихий двор."
        ),
        "price_per_night": Decimal("2100.00"),
        "max_guests": 1,
        "district": "Алексеевский",
        "address_line": "улица Павла Корчагина, 8",
        "location_label": "Москва, Алексеевский район",
        "latitude": Decimal("55.814739"),
        "longitude": Decimal("37.648705"),
        "amenities": ["Wi-Fi", "Рабочее место", "Кухня", "Стиральная машина"],
    },
    {
        "photo_dir": "2",
        "title": "Комната в новостройке у Сигнального проезда",
        "description": (
            "Комната в современной квартире с новым ремонтом, большой кухней и закрытым двором. "
            "Подойдет для командировки или короткой поездки. Удобный выезд к Ботаническому саду "
            "и МЦК Окружная."
        ),
        "price_per_night": Decimal("2600.00"),
        "max_guests": 2,
        "district": "Отрадное",
        "address_line": "Сигнальный проезд, 16",
        "location_label": "Москва, Отрадное, Сигнальный проезд",
        "latitude": Decimal("55.846901"),
        "longitude": Decimal("37.584281"),
        "amenities": ["Wi-Fi", "Лифт", "Кухня", "Закрытый двор", "Кондиционер"],
    },
    {
        "photo_dir": "3",
        "title": "Просторная комната на улице Академика Королева",
        "description": (
            "Просторная комната в спокойной квартире рядом с Останкинским парком. В комнате "
            "двуспальная кровать, шкаф, плотные шторы и отдельная зона для ноутбука. До ВДНХ "
            "можно дойти пешком."
        ),
        "price_per_night": Decimal("2800.00"),
        "max_guests": 2,
        "district": "Останкинский",
        "address_line": "улица Академика Королева, 10",
        "location_label": "Москва, Останкинский район",
        "latitude": Decimal("55.819871"),
        "longitude": Decimal("37.626694"),
        "amenities": ["Wi-Fi", "Рабочее место", "Кухня", "Постельное белье", "Фен"],
    },
    {
        "photo_dir": "4",
        "title": "Тихая комната рядом с метро Белорусская",
        "description": (
            "Комната в центре Москвы для одного-двух гостей. Окна выходят во двор, ночью тихо. "
            "В квартире чистая общая кухня, стиральная машина и быстрый доступ к метро "
            "Белорусская и Савеловская."
        ),
        "price_per_night": Decimal("3200.00"),
        "max_guests": 2,
        "district": "Тверской",
        "address_line": "Лесная улица, 45",
        "location_label": "Москва, район Белорусской",
        "latitude": Decimal("55.779580"),
        "longitude": Decimal("37.586426"),
        "amenities": ["Wi-Fi", "Кухня", "Стиральная машина", "Самостоятельный заезд"],
    },
    {
        "photo_dir": "5",
        "title": "Бюджетная комната на Харьковской улице",
        "description": (
            "Недорогая чистая комната в жилом районе на юге Москвы. Хороший вариант для "
            "студента, стажировки или длительной командировки. В комнате есть кровать, стол, "
            "шкаф и стабильный интернет."
        ),
        "price_per_night": Decimal("1700.00"),
        "max_guests": 1,
        "district": "Бирюлево Западное",
        "address_line": "Харьковская улица, 8к1",
        "location_label": "Москва, Бирюлево Западное",
        "latitude": Decimal("55.590627"),
        "longitude": Decimal("37.644984"),
        "amenities": ["Wi-Fi", "Кухня", "Рабочее место", "Парковка во дворе"],
    },
    {
        "photo_dir": "6",
        "title": "Комната на Чистопрудном бульваре",
        "description": (
            "Комната в историческом центре рядом с Чистыми прудами. Подойдет тем, кому важны "
            "кафе, прогулки по бульварам и быстрый доступ к центру. В квартире поддерживается "
            "чистота, заселение по договоренности."
        ),
        "price_per_night": Decimal("3500.00"),
        "max_guests": 2,
        "district": "Басманный",
        "address_line": "Чистопрудный бульвар, 12к2",
        "location_label": "Москва, Чистые пруды",
        "latitude": Decimal("55.763807"),
        "longitude": Decimal("37.640106"),
        "amenities": ["Wi-Fi", "Кухня", "Фен", "Постельное белье"],
    },
    {
        "photo_dir": "7",
        "title": "Комната в Большом Факельном переулке",
        "description": (
            "Аккуратная комната в районе Таганки с удобной транспортной доступностью. Есть "
            "двуспальная кровать, шкаф, комод и отдельное рабочее место. Рядом кафе, аптеки, "
            "Покровский монастырь и несколько станций метро."
        ),
        "price_per_night": Decimal("2900.00"),
        "max_guests": 2,
        "district": "Таганский",
        "address_line": "Большой Факельный переулок, 3с2",
        "location_label": "Москва, Таганский район",
        "latitude": Decimal("55.742553"),
        "longitude": Decimal("37.668119"),
        "amenities": ["Wi-Fi", "Рабочее место", "Кухня", "Стиральная машина", "Метро рядом"],
    },
    {
        "photo_dir": "8",
        "title": "Комната у Краснопресненской на Конюшковской",
        "description": (
            "Комната в квартире рядом с Красной Пресней и набережной. Удобно для деловых поездок "
            "в центр и Москва-Сити. В комнате свежий текстиль, место для чемодана и быстрый Wi-Fi."
        ),
        "price_per_night": Decimal("3300.00"),
        "max_guests": 2,
        "district": "Пресненский",
        "address_line": "Конюшковская улица, 26",
        "location_label": "Москва, Пресненский район",
        "latitude": Decimal("55.755994"),
        "longitude": Decimal("37.578311"),
        "amenities": ["Wi-Fi", "Кухня", "Рабочее место", "Лифт", "Постельное белье"],
    },
]


async def seed_moscow_rooms(
    session: AsyncSession,
    *,
    settings: Settings,
    photo_archive: Path = DEFAULT_PHOTO_ARCHIVE,
) -> MoscowRoomSeedSummary:
    ensure_s3_configured(settings)
    if not photo_archive.exists():
        raise RuntimeError(f"Photo archive was not found: {photo_archive}")

    owner = await upsert_user(session, DATA_1_USER)
    s3_client = build_s3_client(settings)

    created_or_updated = 0
    uploaded_images = 0

    for payload in ROOM_LISTINGS:
        photo_dir = photo_archive / payload["photo_dir"]
        photo_paths = sorted(
            path
            for path in photo_dir.iterdir()
            if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
        )
        if not photo_paths:
            raise RuntimeError(f"No images found for listing '{payload['title']}' in {photo_dir}")

        images = []
        for sort_order, photo_path in enumerate(photo_paths):
            s3_key = f"{S3_PREFIX}/{payload['photo_dir']}/{photo_path.name}"
            upload_file_to_s3(settings, s3_client, photo_path, s3_key)
            uploaded_images += 1
            images.append(
                {
                    "image_url": public_url(settings, s3_key),
                    "s3_key": s3_key,
                    "sort_order": sort_order,
                    "is_cover": sort_order == 0,
                }
            )

        await upsert_room_listing(
            session,
            owner=owner,
            payload={
                **payload,
                "country": "Россия",
                "city": "Москва",
                "contact_name": "Demo Owner 1",
                "contact_phone": "+7 900 100-10-01",
                "contact_email": "data_1@example.test",
                "is_active": True,
                "images": images,
            },
        )
        created_or_updated += 1

    await session.commit()
    return MoscowRoomSeedSummary(listings=created_or_updated, images=uploaded_images)


async def upsert_room_listing(
    session: AsyncSession,
    *,
    owner: User,
    payload: dict[str, Any],
) -> Listing:
    statement = select(Listing).where(
        Listing.owner_id == owner.id,
        Listing.title == payload["title"],
    )
    listing = await session.scalar(statement)

    listing_values = {
        key: value
        for key, value in payload.items()
        if key not in {"photo_dir", "images", "amenities"}
    }
    listing_values["owner_id"] = owner.id

    if listing is None:
        listing = Listing(**listing_values)
        session.add(listing)
    else:
        for key, value in listing_values.items():
            setattr(listing, key, value)

    await session.flush()
    await replace_listing_images(session, listing=listing, images=payload["images"])
    await replace_listing_amenities(session, listing=listing, amenities=payload["amenities"])
    return listing


async def replace_listing_images(
    session: AsyncSession,
    *,
    listing: Listing,
    images: list[dict[str, Any]],
) -> None:
    desired_keys = {image["s3_key"] for image in images}
    await session.execute(
        delete(ListingImage).where(
            ListingImage.listing_id == listing.id,
            ListingImage.s3_key.not_in(desired_keys),
        )
    )

    for image_payload in images:
        statement = select(ListingImage).where(ListingImage.s3_key == image_payload["s3_key"])
        image = await session.scalar(statement)
        values = {**image_payload, "listing_id": listing.id}
        if image is None:
            session.add(ListingImage(**values))
        else:
            for key, value in values.items():
                setattr(image, key, value)

    await session.flush()


async def replace_listing_amenities(
    session: AsyncSession,
    *,
    listing: Listing,
    amenities: list[str],
) -> None:
    desired_names = set(amenities)
    await session.execute(
        delete(ListingAmenity).where(
            ListingAmenity.listing_id == listing.id,
            ListingAmenity.amenity_name.not_in(desired_names),
        )
    )

    for amenity_name in amenities:
        statement = select(ListingAmenity).where(
            ListingAmenity.listing_id == listing.id,
            ListingAmenity.amenity_name == amenity_name,
        )
        amenity = await session.scalar(statement)
        if amenity is None:
            session.add(ListingAmenity(listing_id=listing.id, amenity_name=amenity_name))

    await session.flush()


def ensure_s3_configured(settings: Settings) -> None:
    if not (
        settings.s3_endpoint_url
        and settings.s3_bucket_name
        and settings.s3_access_key_id
        and settings.s3_secret_access_key
    ):
        raise RuntimeError("S3 storage is not configured in root .env")


def build_s3_client(settings: Settings):
    return boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url,
        region_name=settings.s3_region,
        aws_access_key_id=settings.s3_access_key_id,
        aws_secret_access_key=settings.s3_secret_access_key.get_secret_value()
        if settings.s3_secret_access_key
        else None,
        verify=settings.s3_ca_bundle or True,
    )


def upload_file_to_s3(settings: Settings, s3_client: Any, path: Path, s3_key: str) -> None:
    content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    try:
        s3_client.upload_file(
            str(path),
            settings.s3_bucket_name,
            s3_key,
            ExtraArgs={"ContentType": content_type},
        )
    except (BotoCoreError, ClientError) as exc:
        raise RuntimeError(f"Failed to upload {path} to S3 key {s3_key}") from exc


def public_url(settings: Settings, s3_key: str) -> str:
    if settings.s3_public_base_url:
        return f"{settings.s3_public_base_url.rstrip('/')}/{s3_key}"

    endpoint = (settings.s3_endpoint_url or "").rstrip("/")
    bucket = settings.s3_bucket_name.strip("/")
    return f"{endpoint}/{bucket}/{s3_key}"


async def main() -> None:
    settings = get_settings()
    async with AsyncSessionLocal() as session:
        summary = await seed_moscow_rooms(session, settings=settings)

    print(
        f"Moscow room seed complete: {summary.listings} listings, {summary.images} images uploaded."
    )


if __name__ == "__main__":
    asyncio.run(main())
