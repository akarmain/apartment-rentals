from fastapi import APIRouter

from app.api.dependencies import CurrentUserDep, SessionDep
from app.schemas import NotificationRead
from app.services import NotificationService

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationRead])
async def list_notifications(
    session: SessionDep,
    current_user: CurrentUserDep,
) -> list[NotificationRead]:
    return await NotificationService(session).list_for_user(current_user)


@router.patch("/{notification_id}/read", response_model=NotificationRead)
async def mark_notification_read(
    session: SessionDep,
    current_user: CurrentUserDep,
    notification_id: int,
) -> NotificationRead:
    return await NotificationService(session).mark_read(
        user=current_user,
        notification_id=notification_id,
    )


@router.patch("/read-all")
async def mark_all_notifications_read(
    session: SessionDep,
    current_user: CurrentUserDep,
) -> dict[str, int]:
    return await NotificationService(session).mark_all_read(current_user)
