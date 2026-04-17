from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self, session: AsyncSession) -> None:
        super().__init__(session, User)

    async def get_by_account_key(self, account_key: str) -> User | None:
        statement = select(User).where(User.account_key == account_key)
        return await self.session.scalar(statement)
