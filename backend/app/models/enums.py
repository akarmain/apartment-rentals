from enum import StrEnum


class BookingStatus(StrEnum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    REJECTED = "rejected"
    CANCELED_BY_OWNER = "canceled_by_owner"
    CANCELED_BY_USER = "canceled_by_user"


class NotificationType(StrEnum):
    BOOKING_REQUESTED = "booking_requested"
    BOOKING_CONFIRMED = "booking_confirmed"
    BOOKING_REJECTED = "booking_rejected"
    BOOKING_CANCELED_BY_OWNER = "booking_canceled_by_owner"
    BOOKING_CANCELED_BY_USER = "booking_canceled_by_user"
