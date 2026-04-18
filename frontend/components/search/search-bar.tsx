"use client";

import { useMemo, useState } from "react";

import { LocationModal } from "@/components/search/location-modal";
import { Button } from "@/components/ui/button";
import { Calendar, countNights, formatCalendarDate } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";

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
  const [dateOpen, setDateOpen] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const nights = countNights(value.dateFrom, value.dateTo);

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
        <section className="search-calendar-panel" aria-label="Даты проживания">
          <span className="field-label">Даты проживания</span>
          <Button
            className="date-trigger"
            type="button"
            variant="outline"
            onClick={() => setDateOpen((open) => !open)}
          >
            <span>
              {value.dateFrom && value.dateTo
                ? `${formatCalendarDate(value.dateFrom)} - ${formatCalendarDate(value.dateTo)}`
                : "Выбрать даты"}
            </span>
            {nights > 0 ? <em>{nights} ночи</em> : null}
          </Button>
          {dateOpen ? (
            <div className="search-calendar-popover">
              <div className="search-calendar-heading">
                <div>
                  <span>Заезд и выезд</span>
                  <strong>
                    {value.dateFrom && value.dateTo
                      ? `${formatCalendarDate(value.dateFrom)} - ${formatCalendarDate(value.dateTo)}`
                      : "Выберите диапазон"}
                  </strong>
                </div>
                <Button type="button" variant="ghost" onClick={() => setDateOpen(false)}>
                  Готово
                </Button>
              </div>
              <Calendar
                minDate={today}
                value={{ from: value.dateFrom, to: value.dateTo }}
                onChange={(range) => {
                  patch({ dateFrom: range.from, dateTo: range.to });
                  if (range.from && range.to) {
                    setDateOpen(false);
                  }
                }}
                onInvalidSelection={(message) => setDateError(message || null)}
              />
            </div>
          ) : null}
          {dateError ? <div className="alert-box compact">{dateError}</div> : null}
        </section>
        <label className="field large">
          <span>Локация</span>
          <Button
            className="input-button"
            type="button"
            variant="outline"
            onClick={() => setLocationOpen(true)}
          >
            {value.locationLabel || "Выбрать на карте"}
          </Button>
        </label>
        <label className="field">
          <span>Цена от</span>
          <Input
            inputMode="numeric"
            value={value.minPrice}
            onChange={(event) => patch({ minPrice: event.target.value })}
            placeholder="3000"
          />
        </label>
        <label className="field">
          <span>Цена до</span>
          <Input
            inputMode="numeric"
            value={value.maxPrice}
            onChange={(event) => patch({ maxPrice: event.target.value })}
            placeholder="8000"
          />
        </label>
        <label className="field">
          <span>Гости</span>
          <Input
            inputMode="numeric"
            value={value.guests}
            onChange={(event) => patch({ guests: event.target.value })}
            placeholder="2"
          />
        </label>
        <Button className="search-submit" type="submit">
          Найти
        </Button>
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
