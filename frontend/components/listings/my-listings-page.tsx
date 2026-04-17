"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { formatPrice } from "@/components/listings/listing-card";
import { useIncomingBookings, useMyListings, useSetListingActive } from "@/lib/api/hooks";
import type { Listing } from "@/types/api";

type StatusFilter = "all" | "active" | "inactive";

export function MyListingsPage() {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const listings = useMyListings();
  const incomingBookings = useIncomingBookings();
  const setListingActive = useSetListingActive();

  const bookingCounts = useMemo(() => {
    const counts = new Map<number, number>();
    incomingBookings.data?.forEach((booking) => {
      counts.set(booking.listingId, (counts.get(booking.listingId) ?? 0) + 1);
    });
    return counts;
  }, [incomingBookings.data]);

  const filteredListings = useMemo(() => {
    return (listings.data ?? []).filter((listing) => {
      if (filter === "active") return listing.isActive;
      if (filter === "inactive") return !listing.isActive;
      return true;
    });
  }, [filter, listings.data]);

  function toggleListing(listing: Listing) {
    const nextActive = !listing.isActive;
    const action = nextActive ? "активировать" : "деактивировать";
    const confirmed = window.confirm(`Вы уверены, что хотите ${action} объявление?`);
    if (!confirmed) return;
    setListingActive.mutate({ id: listing.id, active: nextActive });
  }

  return (
    <main className="page-shell">
      <div className="section-heading">
        <div>
          <h1>Мои объявления</h1>
          <p>Активные и неактивные объекты текущего аккаунта.</p>
        </div>
        <Link className="button" href="/listings/new">
          Добавить объявление
        </Link>
      </div>

      <div className="tabs-row" role="tablist" aria-label="Фильтр объявлений">
        {[
          ["all", "Все"],
          ["active", "Активные"],
          ["inactive", "Неактивные"],
        ].map(([value, label]) => (
          <button
            className={`button secondary ${filter === value ? "active" : ""}`}
            key={value}
            type="button"
            onClick={() => setFilter(value as StatusFilter)}
          >
            {label}
          </button>
        ))}
      </div>

      {setListingActive.error ? <ErrorState error={setListingActive.error} /> : null}
      {listings.isLoading ? <LoadingState /> : null}
      {listings.isError ? <ErrorState error={listings.error} /> : null}
      {!listings.isLoading && filteredListings.length === 0 ? (
        <EmptyState title="Объявлений нет" description="Измените фильтр или создайте объявление." />
      ) : null}
      {filteredListings.length ? (
        <div className="owner-listings">
          {filteredListings.map((listing) => (
            <article className="owner-listing-card" key={listing.id}>
              <div>
                <div className="listing-meta">
                  <span className="price">{formatPrice(listing.pricePerNight)}</span>
                  <span className={`status-badge ${listing.isActive ? "confirmed" : "rejected"}`}>
                    {listing.isActive ? "active" : "inactive"}
                  </span>
                </div>
                <h2>{listing.title}</h2>
                <p>{listing.locationLabel}</p>
                <div className="owner-stats">
                  <span>{bookingCounts.get(listing.id) ?? 0} заявок</span>
                  <span>Обновлено {formatDate(listing.updatedAt)}</span>
                </div>
              </div>
              <div className="owner-actions">
                <Link className="button secondary" href={`/listings/${listing.id}`}>
                  Открыть
                </Link>
                <Link className="button secondary" href={`/listings/${listing.id}/edit`}>
                  Редактировать
                </Link>
                <Link className="button secondary" href={`/bookings?listingId=${listing.id}`}>
                  Заявки
                </Link>
                <button
                  className="button secondary"
                  type="button"
                  disabled={setListingActive.isPending}
                  onClick={() => toggleListing(listing)}
                >
                  {listing.isActive ? "Деактивировать" : "Активировать"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </main>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}
