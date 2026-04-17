"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { ListingsResults } from "@/components/listings/listings-results";
import { SearchBar, type SearchFormState } from "@/components/search/search-bar";
import { useListings } from "@/lib/api/hooks";
import type { ListingSearchParams } from "@/types/api";

const DEFAULT_LIMIT = 9;

export function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [limit, setLimit] = useState(DEFAULT_LIMIT);

  const initialForm = useMemo(() => formFromParams(searchParams), [searchParams]);
  const [form, setForm] = useState<SearchFormState>(initialForm);
  const view = searchParams.get("view") === "list" ? "list" : "grid";
  const searched = hasSearchParams(searchParams);

  const query = useListings({
    ...apiParamsFromSearchParams(searchParams),
    limit: String(limit),
  });

  useEffect(() => {
    setForm(formFromParams(searchParams));
  }, [searchParams]);

  function submitSearch() {
    const params = new URLSearchParams();
    setIfPresent(params, "dateFrom", form.dateFrom);
    setIfPresent(params, "dateTo", form.dateTo);
    setIfPresent(params, "locationLabel", form.locationLabel);
    setIfPresent(params, "lat", form.lat);
    setIfPresent(params, "lng", form.lng);
    setIfPresent(params, "radiusKm", form.radiusKm);
    setIfPresent(params, "minPrice", form.minPrice);
    setIfPresent(params, "maxPrice", form.maxPrice);
    setIfPresent(params, "guests", form.guests);
    params.set("view", view);
    setLimit(DEFAULT_LIMIT);
    router.push(`/?${params.toString()}`);
  }

  function toggleView(nextView: "grid" | "list") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", nextView);
    router.push(`/?${params.toString()}`);
  }

  return (
    <main className="page-shell">
      <SearchBar value={form} onChange={setForm} onSubmit={submitSearch} />

      <section className="listings-section" aria-labelledby="listings-title">
        <div className="section-heading">
          <div>
            <h2 id="listings-title">
              {searched
                ? `Найдено ${query.data?.length ?? 0} объявлений`
                : "Квартиры, которые вам понравятся"}
            </h2>
            <p>
              {searched
                ? "Результаты учитывают выбранные фильтры."
                : "Активные объявления из demo-данных появятся после seed."}
            </p>
          </div>
          <div className="view-toggle" aria-label="Вид списка">
            <button
              className={`button secondary ${view === "grid" ? "active" : ""}`}
              type="button"
              onClick={() => toggleView("grid")}
            >
              Сетка
            </button>
            <button
              className={`button secondary ${view === "list" ? "active" : ""}`}
              type="button"
              onClick={() => toggleView("list")}
            >
              Список
            </button>
          </div>
        </div>

        <ListingsResults
          listings={query.data}
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          view={view}
          searched={searched}
          canLoadMore={Boolean(query.data && query.data.length >= limit)}
          onLoadMore={() => setLimit((current) => current + DEFAULT_LIMIT)}
        />
      </section>
    </main>
  );
}

function formFromParams(params: URLSearchParams): SearchFormState {
  return {
    dateFrom: params.get("dateFrom") ?? "",
    dateTo: params.get("dateTo") ?? "",
    locationLabel: params.get("locationLabel") ?? "",
    lat: params.get("lat") ?? "",
    lng: params.get("lng") ?? "",
    radiusKm: params.get("radiusKm") ?? "5",
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
    guests: params.get("guests") ?? "",
  };
}

function apiParamsFromSearchParams(params: URLSearchParams): ListingSearchParams {
  return {
    dateFrom: params.get("dateFrom") ?? undefined,
    dateTo: params.get("dateTo") ?? undefined,
    lat: params.get("lat") ?? undefined,
    lng: params.get("lng") ?? undefined,
    radiusKm: params.get("radiusKm") ?? undefined,
    minPrice: params.get("minPrice") ?? undefined,
    maxPrice: params.get("maxPrice") ?? undefined,
    guests: params.get("guests") ?? undefined,
  };
}

function setIfPresent(params: URLSearchParams, key: string, value: string) {
  if (value.trim()) {
    params.set(key, value.trim());
  }
}

function hasSearchParams(params: URLSearchParams) {
  return ["dateFrom", "dateTo", "lat", "lng", "minPrice", "maxPrice", "guests"].some((key) =>
    params.has(key),
  );
}
