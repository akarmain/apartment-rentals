"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { useBookingAction, useIncomingBookings, useMyBookings } from "@/lib/api/hooks";
import type { Booking, BookingStatus } from "@/types/api";

type BookingTab = "incoming" | "outgoing";
type StatusFilter = "all" | "pending" | "confirmed" | "rejected" | "canceled";
type SortMode = "createdAt" | "startDate";
type BookingAction = "confirm" | "reject" | "cancel-by-owner" | "cancel-by-user";

const statusFilters: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Все" },
  { value: "pending", label: "Ожидают" },
  { value: "confirmed", label: "Подтверждены" },
  { value: "rejected", label: "Отклонены" },
  { value: "canceled", label: "Отменены" },
];

export function BookingsPage() {
  const searchParams = useSearchParams();
  const listingId = searchParams.get("listingId");
  const bookingId = searchParams.get("bookingId");
  const [activeTab, setActiveTab] = useState<BookingTab>("incoming");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("createdAt");
  const [appliedBookingLink, setAppliedBookingLink] = useState<string | null>(null);
  const [dialogState, setDialogState] = useState<{
    booking: Booking;
    action: BookingAction;
  } | null>(null);

  const outgoing = useMyBookings();
  const incoming = useIncomingBookings();
  const activeQuery = activeTab === "incoming" ? incoming : outgoing;
  const activeBookings = activeTab === "incoming" ? incoming.data : outgoing.data;

  useEffect(() => {
    if (!bookingId || appliedBookingLink === bookingId) {
      return;
    }

    const incomingMatch = incoming.data?.some((booking) => String(booking.id) === bookingId);
    const outgoingMatch = outgoing.data?.some((booking) => String(booking.id) === bookingId);

    if (incomingMatch) {
      setActiveTab("incoming");
      setAppliedBookingLink(bookingId);
    } else if (outgoingMatch) {
      setActiveTab("outgoing");
      setAppliedBookingLink(bookingId);
    } else if (!incoming.isLoading && !outgoing.isLoading) {
      setAppliedBookingLink(bookingId);
    }
  }, [appliedBookingLink, bookingId, incoming.data, incoming.isLoading, outgoing.data, outgoing.isLoading]);

  const visibleBookings = useMemo(
    () =>
      filterAndSortBookings({
        bookings: activeBookings ?? [],
        listingId,
        bookingId,
        statusFilter,
        sortMode,
      }),
    [activeBookings, listingId, bookingId, statusFilter, sortMode],
  );

  return (
    <main className="page-shell">
      <div className="section-heading">
        <div>
          <h1>Заявки и уведомления</h1>
          <p>
            {listingId
              ? `Заявки по объявлению #${listingId}.`
              : "Входящие заявки по вашим объявлениям и исходящие заявки гостя."}
          </p>
        </div>
      </div>

      <section className="panel-section bookings-section">
        <div className="bookings-topbar">
          <div className="tabs-row" role="tablist" aria-label="Тип заявок">
            <button
              className={`button secondary ${activeTab === "incoming" ? "active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeTab === "incoming"}
              onClick={() => setActiveTab("incoming")}
            >
              Входящие
            </button>
            <button
              className={`button secondary ${activeTab === "outgoing" ? "active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeTab === "outgoing"}
              onClick={() => setActiveTab("outgoing")}
            >
              Исходящие
            </button>
          </div>

          <div className="bookings-controls">
            <label className="field compact-field">
              <span>Статус</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                {statusFilters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field compact-field">
              <span>Сортировка</span>
              <select
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as SortMode)}
              >
                <option value="createdAt">По дате заявки</option>
                <option value="startDate">По дате заезда</option>
              </select>
            </label>
          </div>
        </div>

        {activeQuery.isLoading ? <LoadingState label="Загрузка заявок" /> : null}
        {activeQuery.isError ? <ErrorState error={activeQuery.error} /> : null}
        {!activeQuery.isLoading && !activeQuery.isError && visibleBookings.length === 0 ? (
          <EmptyState
            title="Заявок нет"
            description="Измените фильтр или переключитесь на другой тип заявок."
          />
        ) : null}

        <div className="booking-list">
          {visibleBookings.map((booking) => (
            <BookingCard
              booking={booking}
              key={booking.id}
              role={activeTab === "incoming" ? "owner" : "guest"}
              onAction={(action) => setDialogState({ booking, action })}
            />
          ))}
        </div>
      </section>

      {dialogState ? (
        <BookingActionDialog
          action={dialogState.action}
          booking={dialogState.booking}
          onClose={() => setDialogState(null)}
        />
      ) : null}
    </main>
  );
}

function BookingCard({
  booking,
  role,
  onAction,
}: {
  booking: Booking;
  role: "owner" | "guest";
  onAction: (action: BookingAction) => void;
}) {
  const title = booking.listing?.title ?? `Объявление #${booking.listingId}`;
  const actions = bookingActions({ booking, role });

  return (
    <article className="booking-card">
      <div className="booking-card-heading">
        <div>
          <Link className="booking-title" href={`/listings/${booking.listingId}`}>
            {title}
          </Link>
          <p>{booking.listing?.locationLabel ?? "Адрес объявления"}</p>
        </div>
        <span className={`status-badge ${booking.status}`}>{statusLabel(booking.status)}</span>
      </div>

      <div className="booking-facts">
        <span>
          <strong>{formatDate(booking.startDate)}</strong> -{" "}
          <strong>{formatDate(booking.endDate)}</strong>
        </span>
        <span>{booking.guestsCount} гостей</span>
        <span>Заявка от {formatDateTime(booking.createdAt)}</span>
      </div>

      <div className="booking-comments">
        {booking.guestComment ? (
          <CommentBlock label="Комментарий гостя" value={booking.guestComment} />
        ) : null}
        {booking.ownerComment ? (
          <CommentBlock label="Комментарий владельца" value={booking.ownerComment} />
        ) : null}
        {booking.cancelReason ? (
          <CommentBlock label="Причина отмены" value={booking.cancelReason} />
        ) : null}
      </div>

      {actions.length ? (
        <div className="booking-actions">
          {actions.map((action) => (
            <button
              className={action.kind === "confirm" ? "button" : "button secondary"}
              key={action.kind}
              type="button"
              onClick={() => onAction(action.kind)}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function BookingActionDialog({
  action,
  booking,
  onClose,
}: {
  action: BookingAction;
  booking: Booking;
  onClose: () => void;
}) {
  const [comment, setComment] = useState("");
  const confirmBooking = useBookingAction("confirm");
  const rejectBooking = useBookingAction("reject");
  const cancelByOwner = useBookingAction("cancel-by-owner");
  const cancelByUser = useBookingAction("cancel-by-user");
  const mutation = {
    confirm: confirmBooking,
    reject: rejectBooking,
    "cancel-by-owner": cancelByOwner,
    "cancel-by-user": cancelByUser,
  }[action];
  const meta = actionMeta(action);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (meta.dangerous && !window.confirm(meta.confirmText)) {
      return;
    }

    mutation.mutate(
      {
        bookingId: booking.id,
        payload:
          action === "confirm" || action === "reject"
            ? { ownerComment: emptyToUndefined(comment) }
            : { cancelReason: emptyToUndefined(comment) },
      },
      {
        onSuccess: onClose,
      },
    );
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal-panel action-dialog" onSubmit={handleSubmit}>
        <div className="modal-heading">
          <div>
            <h2>{meta.title}</h2>
            <p>{booking.listing?.title ?? `Объявление #${booking.listingId}`}</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>

        <label className="field">
          <span>{meta.commentLabel}</span>
          <textarea
            rows={4}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={meta.placeholder}
          />
        </label>

        {mutation.isError ? <ErrorState error={mutation.error} /> : null}

        <div className="modal-actions">
          <button className="button secondary" type="button" onClick={onClose}>
            Отмена
          </button>
          <button className="button" disabled={mutation.isPending} type="submit">
            {mutation.isPending ? "Сохранение..." : meta.submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function CommentBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="comment-block">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

function filterAndSortBookings({
  bookings,
  listingId,
  bookingId,
  statusFilter,
  sortMode,
}: {
  bookings: Booking[];
  listingId: string | null;
  bookingId: string | null;
  statusFilter: StatusFilter;
  sortMode: SortMode;
}) {
  return bookings
    .filter((booking) => {
      if (listingId && String(booking.listingId) !== listingId) {
        return false;
      }
      if (bookingId && String(booking.id) !== bookingId) {
        return false;
      }
      if (statusFilter === "all") {
        return true;
      }
      if (statusFilter === "canceled") {
        return isCanceled(booking.status);
      }
      return booking.status === statusFilter;
    })
    .sort((left, right) => {
      if (sortMode === "startDate") {
        return new Date(left.startDate).getTime() - new Date(right.startDate).getTime();
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
}

function bookingActions({ booking, role }: { booking: Booking; role: "owner" | "guest" }) {
  if (role === "owner" && booking.status === "pending") {
    return [
      { kind: "confirm" as const, label: "Подтвердить" },
      { kind: "reject" as const, label: "Отклонить" },
    ];
  }
  if (role === "owner" && booking.status === "confirmed") {
    return [{ kind: "cancel-by-owner" as const, label: "Отменить бронь" }];
  }
  if (role === "guest" && (booking.status === "pending" || booking.status === "confirmed")) {
    return [{ kind: "cancel-by-user" as const, label: "Отменить заявку" }];
  }

  return [];
}

function actionMeta(action: BookingAction) {
  const meta: Record<
    BookingAction,
    {
      title: string;
      commentLabel: string;
      placeholder: string;
      submitLabel: string;
      dangerous: boolean;
      confirmText: string;
    }
  > = {
    confirm: {
      title: "Подтвердить заявку",
      commentLabel: "Комментарий владельца",
      placeholder: "Например: Ждем вас к 14:00.",
      submitLabel: "Подтвердить",
      dangerous: false,
      confirmText: "",
    },
    reject: {
      title: "Отклонить заявку",
      commentLabel: "Причина отклонения",
      placeholder: "Например: Даты уже заняты.",
      submitLabel: "Отклонить",
      dangerous: true,
      confirmText: "Отклонить эту заявку?",
    },
    "cancel-by-owner": {
      title: "Отменить бронь",
      commentLabel: "Причина отмены",
      placeholder: "Коротко объясните гостю причину отмены.",
      submitLabel: "Отменить бронь",
      dangerous: true,
      confirmText: "Отменить подтвержденную бронь?",
    },
    "cancel-by-user": {
      title: "Отменить заявку",
      commentLabel: "Причина отмены",
      placeholder: "Причина необязательна, но поможет владельцу.",
      submitLabel: "Отменить заявку",
      dangerous: true,
      confirmText: "Отменить эту заявку или бронь?",
    },
  };

  return meta[action];
}

function statusLabel(status: BookingStatus) {
  const labels: Record<BookingStatus, string> = {
    pending: "ожидает",
    confirmed: "подтверждено",
    rejected: "отклонено",
    canceled_by_owner: "отменено владельцем",
    canceled_by_user: "отменено гостем",
  };
  return labels[status];
}

function isCanceled(status: BookingStatus) {
  return status === "canceled_by_owner" || status === "canceled_by_user";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function emptyToUndefined(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}
