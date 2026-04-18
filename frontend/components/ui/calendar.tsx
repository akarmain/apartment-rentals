"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DateRangeValue = {
  from: string;
  to: string;
};

export type DisabledDateRange = {
  startDate: string;
  endDate: string;
};

type CalendarDay = {
  date: Date;
  key: string;
  isCurrentMonth: boolean;
};

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTH_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});
const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function Calendar({
  value,
  disabledRanges = [],
  minDate,
  onChange,
  onInvalidSelection,
}: {
  value: DateRangeValue;
  disabledRanges?: DisabledDateRange[];
  minDate?: string;
  onChange: (value: DateRangeValue) => void;
  onInvalidSelection?: (message: string) => void;
}) {
  const initialMonth = React.useMemo(() => {
    if (value.from) return startOfMonth(parseDate(value.from));
    return startOfMonth(new Date());
  }, [value.from]);
  const [visibleMonth, setVisibleMonth] = React.useState(initialMonth);

  const disabledDateSet = React.useMemo(
    () => buildDisabledDateSet(disabledRanges),
    [disabledRanges],
  );
  const monthDays = React.useMemo(() => buildCalendarDays(visibleMonth), [visibleMonth]);
  const minDateValue = minDate ? parseDate(minDate) : null;

  function selectDay(day: CalendarDay) {
    if (isUnavailable(day.key, disabledDateSet, minDateValue)) {
      onInvalidSelection?.("Эта дата уже занята или недоступна.");
      return;
    }

    if (!value.from || value.to) {
      onChange({ from: day.key, to: "" });
      onInvalidSelection?.("");
      return;
    }

    if (day.key <= value.from) {
      onChange({ from: day.key, to: "" });
      onInvalidSelection?.("");
      return;
    }

    if (rangeContainsUnavailable(value.from, day.key, disabledDateSet)) {
      onInvalidSelection?.("В выбранном диапазоне есть занятые даты.");
      return;
    }

    onChange({ from: value.from, to: day.key });
    onInvalidSelection?.("");
  }

  return (
    <div className="ui-calendar" aria-label="Календарь выбора дат">
      <div className="ui-calendar-header">
        <Button
          aria-label="Предыдущий месяц"
          size="icon"
          type="button"
          variant="ghost"
          onClick={() => setVisibleMonth(addMonths(visibleMonth, -1))}
        >
          ‹
        </Button>
        <strong>{capitalize(MONTH_FORMATTER.format(visibleMonth))}</strong>
        <Button
          aria-label="Следующий месяц"
          size="icon"
          type="button"
          variant="ghost"
          onClick={() => setVisibleMonth(addMonths(visibleMonth, 1))}
        >
          ›
        </Button>
      </div>

      <div className="ui-calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>

      <div className="ui-calendar-grid">
        {monthDays.map((day) => {
          const disabled = isUnavailable(day.key, disabledDateSet, minDateValue);
          const selectedStart = value.from === day.key;
          const selectedEnd = value.to === day.key;
          const inRange = Boolean(value.from && value.to && value.from < day.key && day.key < value.to);

          return (
            <button
              aria-label={DAY_LABEL_FORMATTER.format(day.date)}
              aria-pressed={selectedStart || selectedEnd || inRange}
              className={cn(
                "ui-calendar-day",
                !day.isCurrentMonth && "outside",
                disabled && "disabled",
                inRange && "in-range",
                selectedStart && "range-start",
                selectedEnd && "range-end",
              )}
              disabled={disabled}
              key={day.key}
              type="button"
              onClick={() => selectDay(day)}
            >
              {day.date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function formatCalendarDate(value: string) {
  if (!value) return "";
  return DAY_LABEL_FORMATTER.format(parseDate(value));
}

export function countNights(from: string, to: string) {
  if (!from || !to) return 0;
  const diffMs = parseDate(to).getTime() - parseDate(from).getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

export function rangeContainsUnavailable(
  from: string,
  to: string,
  disabledDateSet: Set<string>,
) {
  const cursor = parseDate(from);
  const end = parseDate(to);

  while (cursor.getTime() <= end.getTime()) {
    if (disabledDateSet.has(formatDateKey(cursor))) {
      return true;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return false;
}

function isUnavailable(dateKey: string, disabledDateSet: Set<string>, minDate: Date | null) {
  if (disabledDateSet.has(dateKey)) return true;
  return Boolean(minDate && parseDate(dateKey).getTime() < stripTime(minDate).getTime());
}

function buildDisabledDateSet(ranges: DisabledDateRange[]) {
  const disabled = new Set<string>();

  for (const range of ranges) {
    const cursor = parseDate(range.startDate);
    const end = parseDate(range.endDate);

    while (cursor.getTime() <= end.getTime()) {
      disabled.add(formatDateKey(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return disabled;
}

function buildCalendarDays(month: Date): CalendarDay[] {
  const first = startOfMonth(month);
  const firstWeekday = mondayBasedWeekday(first);
  const start = new Date(first);
  start.setDate(first.getDate() - firstWeekday);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      key: formatDateKey(date),
      isCurrentMonth: date.getMonth() === month.getMonth(),
    };
  });
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function mondayBasedWeekday(date: Date) {
  return (date.getDay() + 6) % 7;
}

function stripTime(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
