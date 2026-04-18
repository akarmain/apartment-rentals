"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";

import { ErrorState, LoadingState } from "@/components/common/states";
import { formatPrice } from "@/components/listings/listing-card";
import { Calendar, countNights, formatCalendarDate } from "@/components/ui/calendar";
import { useCreateBooking, useListing, useMyListings } from "@/lib/api/hooks";
import type { Listing } from "@/types/api";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80";

export function ListingDetail({ id }: { id: string }) {
  const listing = useListing(id);
  const myListings = useMyListings();

  if (listing.isLoading) return <LoadingState label="Загрузка объявления" />;
  if (listing.isError) return <ErrorState error={listing.error} />;
  if (!listing.data) return null;

  const cover = listing.data.images.find((image) => image.isCover) ?? listing.data.images[0];
  const isOwned = myListings.data?.some((item) => item.id === listing.data.id) ?? false;

  return (
    <main className="page-shell detail-page">
      <img
        className="detail-image"
        src={cover?.imageUrl || FALLBACK_IMAGE}
        alt={listing.data.title}
      />
      <section className="detail-layout">
        <div className="detail-main">
          <div className="section-heading">
            <div>
              <h1>{listing.data.title}</h1>
              <p>{listing.data.locationLabel}</p>
            </div>
            <span className="price">{formatPrice(listing.data.pricePerNight)}</span>
          </div>
          <p className="detail-description">{listing.data.description}</p>
          <div className="tag-row">
            {listing.data.amenities.map((amenity) => (
              <span className="tag" key={amenity.id}>
                {amenity.amenityName}
              </span>
            ))}
          </div>
        </div>
        <aside className="booking-preview">
          {myListings.isLoading ? (
            <>
              <h2>Бронирование</h2>
              <p>Проверяем активный аккаунт.</p>
            </>
          ) : isOwned ? (
            <OwnerPanel listing={listing.data} />
          ) : (
            <BookingPanel listing={listing.data} />
          )}
        </aside>
      </section>
    </main>
  );
}

function OwnerPanel({ listing }: { listing: Listing }) {
  return (
    <>
      <h2>Ваше объявление</h2>
      <p>Гости не видят контакты до отправки заявки. Управляйте объектом в личном разделе.</p>
      <p>Контакт: {listing.contactName}</p>
      <div className="booking-actions">
        <Link className="button secondary" href={`/listings/${listing.id}/edit`}>
          Редактировать
        </Link>
        <Link className="button secondary" href={`/bookings?listingId=${listing.id}`}>
          Заявки
        </Link>
      </div>
    </>
  );
}

function BookingPanel({ listing }: { listing: Listing }) {
  const [form, setForm] = useState({
    startDate: "",
    endDate: "",
    guestsCount: "1",
    guestComment: "",
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [createdBookingId, setCreatedBookingId] = useState<number | null>(null);
  const createBooking = useCreateBooking();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const nights = countNights(form.startDate, form.endDate);
  const totalPrice = Number(listing.pricePerNight) * nights;

  function patch(next: Partial<typeof form>) {
    setForm((current) => ({ ...current, ...next }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errorMessage = validateBookingForm(form, listing.maxGuests);
    setValidationError(errorMessage);
    setCreatedBookingId(null);

    if (errorMessage) {
      return;
    }

    createBooking.mutate(
      {
        listingId: listing.id,
        startDate: form.startDate,
        endDate: form.endDate,
        guestsCount: Number(form.guestsCount),
        guestComment: form.guestComment.trim() || undefined,
      },
      {
        onSuccess: (booking) => {
          setCreatedBookingId(booking.id);
          setForm((current) => ({ ...current, guestComment: "" }));
        },
      },
    );
  }

  if (!listing.isActive) {
    return (
      <>
        <h2>Бронирование</h2>
        <div className="alert-box compact">Объявление неактивно, новые заявки недоступны.</div>
      </>
    );
  }

  return (
    <form className="booking-form" onSubmit={handleSubmit}>
      <h2>Бронирование</h2>
      <p>{formatPrice(listing.pricePerNight)} за ночь</p>

      {createdBookingId ? (
        <div className="success-box">
          <strong>Запрос на бронирование отправлен</strong>
          <span>Дождитесь подтверждения владельца.</span>
          <Link href={`/bookings?bookingId=${createdBookingId}`}>Открыть заявку</Link>
        </div>
      ) : null}
      {validationError ? <div className="alert-box compact">{validationError}</div> : null}
      {createBooking.isError ? <ErrorState error={createBooking.error} /> : null}

      <section className="calendar-section" aria-label="Выбор дат бронирования">
        <Calendar
          disabledRanges={listing.unavailableRanges}
          minDate={today}
          value={{ from: form.startDate, to: form.endDate }}
          onChange={(range) => patch({ startDate: range.from, endDate: range.to })}
          onInvalidSelection={(message) => setValidationError(message || null)}
        />
        <div className="calendar-summary">
          <span>
            Заезд: <strong>{form.startDate ? formatCalendarDate(form.startDate) : "не выбран"}</strong>
          </span>
          <span>
            Выезд: <strong>{form.endDate ? formatCalendarDate(form.endDate) : "не выбран"}</strong>
          </span>
          {nights > 0 ? (
            <span>
              {nights} ночи, итого <strong>{formatPrice(String(totalPrice))}</strong>
            </span>
          ) : (
            <span>Выберите дату заезда и дату выезда.</span>
          )}
        </div>
      </section>

      <label className="field">
        <span>Гостей</span>
        <input
          inputMode="numeric"
          required
          value={form.guestsCount}
          onChange={(event) => patch({ guestsCount: event.target.value })}
        />
      </label>
      <label className="field">
        <span>Комментарий гостя</span>
        <textarea
          rows={3}
          value={form.guestComment}
          onChange={(event) => patch({ guestComment: event.target.value })}
          placeholder="Например: приедем после 18:00"
        />
      </label>

      <button className="button" disabled={createBooking.isPending} type="submit">
        {createBooking.isPending ? "Отправка..." : "Отправить заявку"}
      </button>
    </form>
  );
}

function validateBookingForm(
  form: { startDate: string; endDate: string; guestsCount: string },
  maxGuests: number,
) {
  const guestsCount = Number(form.guestsCount);

  if (!form.startDate || !form.endDate) {
    return "Укажите даты заезда и выезда.";
  }
  if (new Date(form.endDate) <= new Date(form.startDate)) {
    return "Дата выезда должна быть позже даты заезда.";
  }
  if (!Number.isInteger(guestsCount) || guestsCount <= 0) {
    return "Количество гостей должно быть целым числом больше 0.";
  }
  if (guestsCount > maxGuests) {
    return `Максимум гостей для объявления: ${maxGuests}.`;
  }

  return null;
}
