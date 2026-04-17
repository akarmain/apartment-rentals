from typing import Generic, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import Base

ModelT = TypeVar("ModelT", bound=Base)


class BaseRepository(Generic[ModelT]):
    def __init__(self, session: AsyncSession, model: type[ModelT]) -> None:
        self.session = session
        self.model = model

    async def get(self, item_id: int) -> ModelT | None:
        return await self.session.get(self.model, item_id)

    async def list(self, *, limit: int = 100, offset: int = 0) -> list[ModelT]:
        statement = self.base_query().limit(limit).offset(offset)
        result = await self.session.scalars(statement)
        return list(result)

    async def count(self) -> int:
        statement = select(func.count()).select_from(self.model)
        return await self.session.scalar(statement) or 0

    async def add(self, instance: ModelT) -> ModelT:
        self.session.add(instance)
        await self.session.flush()
        return instance

    async def delete(self, instance: ModelT) -> None:
        await self.session.delete(instance)
        await self.session.flush()

    def base_query(self) -> Select[tuple[ModelT]]:
        return select(self.model)
