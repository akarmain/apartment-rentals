from fastapi import APIRouter

from app.api.routes import bookings, health, listings, notifications, uploads

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(listings.router)
api_router.include_router(bookings.router)
api_router.include_router(notifications.router)
api_router.include_router(uploads.router)
