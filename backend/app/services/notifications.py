from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Booking, Listing, Notification, NotificationType, User
from app.repositories import NotificationRepository


class NotificationService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.notifications = NotificationRepository(session)

    async def list_for_user(self, user: User) -> list[Notification]:
        return await self.notifications.list_for_user(user.id)

    async def mark_read(self, *, user: User, notification_id: int) -> Notification:
        notification = await self.notifications.get_for_user(notification_id, user.id)
        if notification is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Notification was not found",
            )

        if not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.now(timezone.utc)

        await self.session.commit()
        await self.session.refresh(notification)
        return notification

    async def mark_all_read(self, user: User) -> dict[str, int]:
        updated_count = await self.notifications.mark_all_read(user.id)
        await self.session.commit()
        return {"updated": updated_count}

    async def create_booking_notification(
        self,
        *,
        recipient: User,
        actor: User | None,
        listing: Listing,
        booking: Booking,
        notification_type: NotificationType,
        title: str,
        body: str,
    ) -> Notification:
        notification = Notification(
            recipient_user_id=recipient.id,
            actor_user_id=actor.id if actor is not None else None,
            listing_id=listing.id,
            booking_id=booking.id,
            type=notification_type.value,
            title=title,
            body=body,
        )
        self.session.add(notification)
        await self.session.flush()
        return notification
