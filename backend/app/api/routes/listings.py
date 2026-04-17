from datetime import date
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies import CurrentUserDep, SessionDep
from app.schemas import ListingCreate, ListingRead, ListingUpdate
from app.services import ListingService

router = APIRouter(tags=["listings"])


@router.get("/listings", response_model=list[ListingRead])
async def list_listings(
    session: SessionDep,
    date_from: Annotated[date | None, Query(alias="dateFrom")] = None,
    date_to: Annotated[date | None, Query(alias="dateTo")] = None,
    lat: Decimal | None = None,
    lng: Decimal | None = None,
    radius_km: Annotated[Decimal | None, Query(alias="radiusKm", gt=0)] = None,
    min_price: Annotated[Decimal | None, Query(alias="minPrice", ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(alias="maxPrice", ge=0)] = None,
    guests: Annotated[int | None, Query(gt=0)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> list[ListingRead]:
    return await ListingService(session).search(
        date_from=date_from,
        date_to=date_to,
        lat=lat,
        lng=lng,
        radius_km=radius_km,
        min_price=min_price,
        max_price=max_price,
        guests=guests,
        page=page,
        limit=limit,
    )


@router.get("/listings/{listing_id}", response_model=ListingRead)
async def get_listing(session: SessionDep, listing_id: int) -> ListingRead:
    return await ListingService(session).get(listing_id)


@router.post("/listings", response_model=ListingRead, status_code=status.HTTP_201_CREATED)
async def create_listing(
    session: SessionDep,
    current_user: CurrentUserDep,
    payload: ListingCreate,
) -> ListingRead:
    return await ListingService(session).create(owner=current_user, payload=payload)


@router.patch("/listings/{listing_id}", response_model=ListingRead)
async def update_listing(
    session: SessionDep,
    current_user: CurrentUserDep,
    listing_id: int,
    payload: ListingUpdate,
) -> ListingRead:
    return await ListingService(session).update(
        user=current_user,
        listing_id=listing_id,
        payload=payload,
    )


@router.patch("/listings/{listing_id}/deactivate", response_model=ListingRead)
async def deactivate_listing(
    session: SessionDep,
    current_user: CurrentUserDep,
    listing_id: int,
) -> ListingRead:
    return await ListingService(session).set_active(
        user=current_user,
        listing_id=listing_id,
        is_active=False,
    )


@router.patch("/listings/{listing_id}/activate", response_model=ListingRead)
async def activate_listing(
    session: SessionDep,
    current_user: CurrentUserDep,
    listing_id: int,
) -> ListingRead:
    return await ListingService(session).set_active(
        user=current_user,
        listing_id=listing_id,
        is_active=True,
    )


@router.get("/my/listings", response_model=list[ListingRead])
async def list_my_listings(
    session: SessionDep,
    current_user: CurrentUserDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ListingRead]:
    return await ListingService(session).list_my(user=current_user, limit=limit, offset=offset)
