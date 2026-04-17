from fastapi import APIRouter, status

from app.api.dependencies import CurrentUserDep, SessionDep
from app.schemas import BookingCreate, BookingRead, BookingStatusUpdate
from app.services import BookingService

router = APIRouter(tags=["bookings"])


@router.post("/bookings", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
async def create_booking(
    session: SessionDep,
    current_user: CurrentUserDep,
    payload: BookingCreate,
) -> BookingRead:
    return await BookingService(session).create(guest=current_user, payload=payload)


@router.get("/my/bookings", response_model=list[BookingRead])
async def list_my_bookings(session: SessionDep, current_user: CurrentUserDep) -> list[BookingRead]:
    return await BookingService(session).list_my(current_user)


@router.get("/my/incoming-bookings", response_model=list[BookingRead])
async def list_incoming_bookings(
    session: SessionDep,
    current_user: CurrentUserDep,
) -> list[BookingRead]:
    return await BookingService(session).list_incoming(current_user)


@router.patch("/bookings/{booking_id}/confirm", response_model=BookingRead)
async def confirm_booking(
    session: SessionDep,
    current_user: CurrentUserDep,
    booking_id: int,
    payload: BookingStatusUpdate,
) -> BookingRead:
    return await BookingService(session).confirm(
        owner=current_user,
        booking_id=booking_id,
        payload=payload,
    )


@router.patch("/bookings/{booking_id}/reject", response_model=BookingRead)
async def reject_booking(
    session: SessionDep,
    current_user: CurrentUserDep,
    booking_id: int,
    payload: BookingStatusUpdate,
) -> BookingRead:
    return await BookingService(session).reject(
        owner=current_user,
        booking_id=booking_id,
        payload=payload,
    )


@router.patch("/bookings/{booking_id}/cancel-by-owner", response_model=BookingRead)
async def cancel_booking_by_owner(
    session: SessionDep,
    current_user: CurrentUserDep,
    booking_id: int,
    payload: BookingStatusUpdate,
) -> BookingRead:
    return await BookingService(session).cancel_by_owner(
        owner=current_user,
        booking_id=booking_id,
        payload=payload,
    )


@router.patch("/bookings/{booking_id}/cancel-by-user", response_model=BookingRead)
async def cancel_booking_by_user(
    session: SessionDep,
    current_user: CurrentUserDep,
    booking_id: int,
    payload: BookingStatusUpdate,
) -> BookingRead:
    return await BookingService(session).cancel_by_user(
        guest=current_user,
        booking_id=booking_id,
        payload=payload,
    )
