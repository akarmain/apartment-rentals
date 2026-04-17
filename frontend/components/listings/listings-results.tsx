"use client";

import { EmptyState, ErrorState, ListingSkeletons } from "@/components/common/states";
import { ListingCard } from "@/components/listings/listing-card";
import type { Listing } from "@/types/api";

export function ListingsResults({
  listings,
  isLoading,
  isError,
  error,
  view,
  searched,
  canLoadMore,
  onLoadMore,
}: {
  listings: Listing[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  view: "grid" | "list";
  searched: boolean;
  canLoadMore: boolean;
  onLoadMore: () => void;
}) {
  if (isLoading) {
    return <ListingSkeletons />;
  }

  if (isError) {
    return <ErrorState error={error} />;
  }

  if (!listings?.length) {
    return (
      <EmptyState
        title="По вашему запросу ничего не найдено"
        description="Измените даты, бюджет, район или количество гостей."
      />
    );
  }

  return (
    <>
      <div className={view === "grid" ? "listing-grid" : "listing-list"}>
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} view={view} />
        ))}
      </div>
      <div className="load-more-row">
        <button className="button secondary" type="button" onClick={onLoadMore}>
          {canLoadMore ? "Показать еще" : searched ? "Обновить результаты" : "Показать еще"}
        </button>
      </div>
    </>
  );
}
