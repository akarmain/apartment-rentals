"use client";

import { useState } from "react";

import { LocationModal } from "@/components/search/location-modal";

export type SearchFormState = {
  dateFrom: string;
  dateTo: string;
  locationLabel: string;
  lat: string;
  lng: string;
  radiusKm: string;
  minPrice: string;
  maxPrice: string;
  guests: string;
};

export function SearchBar({
  value,
  onChange,
  onSubmit,
}: {
  value: SearchFormState;
  onChange: (value: SearchFormState) => void;
  onSubmit: () => void;
}) {
  const [locationOpen, setLocationOpen] = useState(false);

  function patch(next: Partial<SearchFormState>) {
    onChange({ ...value, ...next });
  }

  return (
    <section className="search-section" aria-labelledby="search-title">
      <div className="search-intro">
        <h1 id="search-title">Найдите квартиру на нужные даты</h1>
        <p>Выберите район, радиус, бюджет и количество гостей.</p>
      </div>

      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <label className="field">
          <span>Заезд</span>
          <input
            type="date"
            value={value.dateFrom}
            onChange={(event) => patch({ dateFrom: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Выезд</span>
          <input
            type="date"
            value={value.dateTo}
            onChange={(event) => patch({ dateTo: event.target.value })}
          />
        </label>
        <label className="field large">
          <span>Локация</span>
          <button className="input-button" type="button" onClick={() => setLocationOpen(true)}>
            {value.locationLabel || "Выбрать на карте"}
          </button>
        </label>
        <label className="field">
          <span>Цена от</span>
          <input
            inputMode="numeric"
            value={value.minPrice}
            onChange={(event) => patch({ minPrice: event.target.value })}
            placeholder="3000"
          />
        </label>
        <label className="field">
          <span>Цена до</span>
          <input
            inputMode="numeric"
            value={value.maxPrice}
            onChange={(event) => patch({ maxPrice: event.target.value })}
            placeholder="8000"
          />
        </label>
        <label className="field">
          <span>Гости</span>
          <input
            inputMode="numeric"
            value={value.guests}
            onChange={(event) => patch({ guests: event.target.value })}
            placeholder="2"
          />
        </label>
        <button className="button search-submit" type="submit">
          Найти
        </button>
      </form>

      <LocationModal
        open={locationOpen}
        value={{
          locationLabel: value.locationLabel,
          latitude: value.lat,
          longitude: value.lng,
          radiusKm: value.radiusKm || "5",
        }}
        onClose={() => setLocationOpen(false)}
        onApply={(location) =>
          patch({
            locationLabel: location.locationLabel,
            lat: location.latitude,
            lng: location.longitude,
            radiusKm: location.radiusKm,
          })
        }
      />
    </section>
  );
}
