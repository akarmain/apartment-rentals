from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Notification
from app.repositories.base import BaseRepository


class NotificationRepository(BaseRepository[Notification]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, Notification)

    async def list_for_user(self, recipient_user_id: int, *, limit: int = 50) -> list[Notification]:
        statement = (
            select(Notification)
            .where(Notification.recipient_user_id == recipient_user_id)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        result = await self.session.scalars(statement)
        return list(result)

    async def get_for_user(
        self, notification_id: int, recipient_user_id: int
    ) -> Notification | None:
        statement = select(Notification).where(
            Notification.id == notification_id,
            Notification.recipient_user_id == recipient_user_id,
        )
        return await self.session.scalar(statement)

    async def mark_all_read(self, recipient_user_id: int) -> int:
        notifications = await self.list_for_user(recipient_user_id, limit=500)
        now = datetime.now(timezone.utc)
        updated_count = 0

        for notification in notifications:
            if not notification.is_read:
                notification.is_read = True
                notification.read_at = now
                updated_count += 1

        await self.session.flush()
        return updated_count
