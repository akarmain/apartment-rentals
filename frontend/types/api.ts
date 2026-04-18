export type AccountKey = "new_0" | "new_1" | "data_0" | "data_1";

export type ListingImage = {
  id: number;
  listingId: number;
  imageUrl: string;
  s3Key: string;
  sortOrder: number;
  isCover: boolean;
  createdAt: string;
};

export type ListingAmenity = {
  id: number;
  listingId: number;
  amenityName: string;
  createdAt: string;
};

export type ListingUnavailableRange = {
  startDate: string;
  endDate: string;
};

export type Listing = {
  id: number;
  ownerId: number;
  title: string;
  description: string;
  pricePerNight: string;
  maxGuests: number;
  country: string | null;
  city: string;
  district: string | null;
  addressLine: string | null;
  locationLabel: string;
  latitude: string | null;
  longitude: string | null;
  contactName: string;
  contactPhone: string | null;
  contactEmail: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  images: ListingImage[];
  amenities: ListingAmenity[];
  unavailableRanges: ListingUnavailableRange[];
};

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "canceled_by_owner"
  | "canceled_by_user";

export type BookingListing = {
  id: number;
  title: string;
  locationLabel: string;
  pricePerNight: string;
};

export type Booking = {
  id: number;
  listingId: number;
  listing: BookingListing | null;
  guestUserId: number;
  startDate: string;
  endDate: string;
  guestsCount: number;
  status: BookingStatus;
  guestComment: string | null;
  ownerComment: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  decidedAt: string | null;
  canceledAt: string | null;
};

export type BookingActionPayload = {
  ownerComment?: string;
  cancelReason?: string;
};

export type BookingCreatePayload = {
  listingId: number;
  startDate: string;
  endDate: string;
  guestsCount: number;
  guestComment?: string;
};

export type Notification = {
  id: number;
  recipientUserId: number;
  actorUserId: number | null;
  listingId: number | null;
  bookingId: number | null;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  readAt: string | null;
};

export type ApiErrorPayload = {
  detail?: string | Array<{ msg?: string }>;
};

export type ListingSearchParams = {
  dateFrom?: string;
  dateTo?: string;
  lat?: string;
  lng?: string;
  radiusKm?: string;
  minPrice?: string;
  maxPrice?: string;
  guests?: string;
  page?: string;
  limit?: string;
};

export type ListingFormPayload = {
  title: string;
  description: string;
  pricePerNight: number;
  maxGuests: number;
  country?: string;
  city: string;
  district?: string;
  addressLine?: string;
  locationLabel: string;
  latitude?: number;
  longitude?: number;
  contactName: string;
  contactPhone?: string;
  contactEmail?: string;
  isActive?: boolean;
  images?: Array<{
    imageUrl: string;
    s3Key: string;
    sortOrder: number;
    isCover: boolean;
  }>;
  amenities?: Array<{ amenityName: string }>;
};

export type UploadedImage = {
  imageUrl: string;
  s3Key: string;
  sortOrder: number;
  isCover: boolean;
};

export type UploadResponse = {
  imageUrl: string;
  s3Key: string;
};
