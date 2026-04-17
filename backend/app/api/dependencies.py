from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models import User
from app.repositories import UserRepository

SessionDep = Annotated[AsyncSession, Depends(get_session)]


async def get_current_user(
    session: SessionDep,
    user_header: Annotated[str | None, Header(alias="X-User-Id")] = None,
) -> User:
    if not user_header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-User-Id header is required",
        )

    user = None
    if user_header.isdigit():
        user = await session.get(User, int(user_header))
    if user is None:
        user = await UserRepository(session).get_by_account_key(user_header)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Active test account was not found",
        )

    return user


CurrentUserDep = Annotated[User, Depends(get_current_user)]
