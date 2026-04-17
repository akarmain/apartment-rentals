"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { useAccountStore } from "@/stores/account-store";
import type {
  Booking,
  BookingActionPayload,
  BookingCreatePayload,
  Listing,
  ListingFormPayload,
  ListingSearchParams,
  Notification,
  UploadResponse,
} from "@/types/api";

export const queryKeys = {
  listings: (params: ListingSearchParams) => ["listings", params] as const,
  listing: (id: string | number) => ["listing", String(id)] as const,
  myListings: (accountKey: string) => ["my-listings", accountKey] as const,
  myBookings: (accountKey: string) => ["my-bookings", accountKey] as const,
  incomingBookings: (accountKey: string) => ["incoming-bookings", accountKey] as const,
  notifications: (accountKey: string) => ["notifications", accountKey] as const,
};

export function useListings(params: ListingSearchParams) {
  return useQuery({
    queryKey: queryKeys.listings(params),
    queryFn: () => apiFetch<Listing[]>("/listings", { query: params }),
  });
}

export function useListing(id: string | number) {
  return useQuery({
    queryKey: queryKeys.listing(id),
    queryFn: () => apiFetch<Listing>(`/listings/${id}`),
    enabled: Boolean(id),
  });
}

export function useMyListings() {
  const accountKey = useAccountStore((state) => state.accountKey);
  return useQuery({
    queryKey: queryKeys.myListings(accountKey),
    queryFn: () => apiFetch<Listing[]>("/my/listings", { accountKey }),
  });
}

export function useCreateListing() {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ListingFormPayload) =>
      apiFetch<Listing>("/listings", {
        method: "POST",
        accountKey,
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myListings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useUpdateListing(id: string | number) {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<ListingFormPayload>) =>
      apiFetch<Listing>(`/listings/${id}`, {
        method: "PATCH",
        accountKey,
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listing(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myListings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useSetListingActive() {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      apiFetch<Listing>(`/listings/${id}/${active ? "activate" : "deactivate"}`, {
        method: "PATCH",
        accountKey,
      }),
    onSuccess: (listing) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listing(listing.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myListings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useUploadListingImage() {
  const accountKey = useAccountStore((state) => state.accountKey);

  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      return apiFetch<UploadResponse>("/uploads/listing-image", {
        method: "POST",
        accountKey,
        body: formData,
      });
    },
  });
}

export function useMyBookings() {
  const accountKey = useAccountStore((state) => state.accountKey);
  return useQuery({
    queryKey: queryKeys.myBookings(accountKey),
    queryFn: () => apiFetch<Booking[]>("/my/bookings", { accountKey }),
  });
}

export function useIncomingBookings() {
  const accountKey = useAccountStore((state) => state.accountKey);
  return useQuery({
    queryKey: queryKeys.incomingBookings(accountKey),
    queryFn: () => apiFetch<Booking[]>("/my/incoming-bookings", { accountKey }),
  });
}

export function useCreateBooking() {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BookingCreatePayload) =>
      apiFetch<Booking>("/bookings", {
        method: "POST",
        accountKey,
        body: payload,
      }),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myBookings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.incomingBookings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.listing(booking.listingId) });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useBookingAction(
  action: "confirm" | "reject" | "cancel-by-owner" | "cancel-by-user",
) {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookingId, payload }: { bookingId: number; payload: BookingActionPayload }) =>
      apiFetch<Booking>(`/bookings/${bookingId}/${action}`, {
        method: "PATCH",
        accountKey,
        body: payload,
      }),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myBookings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.incomingBookings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications(accountKey) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.listing(booking.listingId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myListings(accountKey) });
      void queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useNotifications() {
  const accountKey = useAccountStore((state) => state.accountKey);
  return useQuery({
    queryKey: queryKeys.notifications(accountKey),
    queryFn: () => apiFetch<Notification[]>("/notifications", { accountKey }),
  });
}

export function useMarkNotificationRead() {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: number) =>
      apiFetch<Notification>(`/notifications/${notificationId}/read`, {
        method: "PATCH",
        accountKey,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications(accountKey) });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const accountKey = useAccountStore((state) => state.accountKey);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiFetch<{ updated: number }>("/notifications/read-all", {
        method: "PATCH",
        accountKey,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications(accountKey) });
    },
  });
}
