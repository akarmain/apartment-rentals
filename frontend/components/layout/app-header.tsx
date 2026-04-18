"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/lib/api/hooks";
import { TEST_ACCOUNTS, useAccountStore } from "@/stores/account-store";
import type { AccountKey, Notification } from "@/types/api";

export function AppHeader() {
  const queryClient = useQueryClient();
  const accountKey = useAccountStore((state) => state.accountKey);
  const setAccountKey = useAccountStore((state) => state.setAccountKey);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const unreadCount = notifications.data?.filter((item) => !item.isRead).length ?? 0;

  function handleAccountChange(nextAccount: AccountKey) {
    setAccountKey(nextAccount);
    void queryClient.invalidateQueries();
  }

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link className="logo" href="/">
          Копейка
        </Link>

        <nav className="topbar-nav" aria-label="Основная навигация">
          <Link href="/my-listings">Мои объявления</Link>
          <Link href="/bookings">Заявки и уведомления</Link>
        </nav>

        <div className="topbar-actions">
          <label className="account-picker">
            <span>Аккаунт</span>
            <Select
              aria-label="Активный аккаунт"
              value={accountKey}
              onChange={(event) => handleAccountChange(event.target.value as AccountKey)}
            >
              {TEST_ACCOUNTS.map((account) => (
                <option key={account.key} value={account.key}>
                  {account.label}
                </option>
              ))}
            </Select>
          </label>

          <div className="popover-wrap">
            <Button
              type="button"
              variant="outline"
              onClick={() => setNotificationsOpen((value) => !value)}
            >
              Мои уведомления{unreadCount ? ` (${unreadCount})` : ""}
            </Button>
            {notificationsOpen ? (
              <div className="notifications-popover">
                <div className="notification-popover-head">
                  <div className="popover-title">Уведомления</div>
                  {notifications.data?.length ? (
                    <button
                      className="link-button"
                      disabled={markAllRead.isPending || unreadCount === 0}
                      type="button"
                      onClick={() => markAllRead.mutate()}
                    >
                      Прочитать все
                    </button>
                  ) : null}
                </div>
                {notifications.isLoading ? <p>Загрузка...</p> : null}
                {notifications.isError ? <p>Не удалось загрузить уведомления.</p> : null}
                {notifications.data?.length === 0 ? <p>Новых уведомлений нет.</p> : null}
                <div className="notification-list">
                  {notifications.data?.slice(0, 6).map((notification) => (
                    <Link
                      className={`notification-item ${notification.isRead ? "" : "unread"}`}
                      href={notificationHref(notification)}
                      key={notification.id}
                      onClick={() => {
                        setNotificationsOpen(false);
                        if (!notification.isRead) {
                          markRead.mutate(notification.id);
                        }
                      }}
                    >
                      <strong>{notification.title}</strong>
                      <span>{notification.body}</span>
                      <small>{notificationLinkLabel(notification)}</small>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <Link className="ui-button ui-button-default ui-button-size-default" href="/listings/new">
            Добавить объявление
          </Link>
        </div>
      </div>
    </header>
  );
}

function notificationHref(notification: Notification) {
  if (notification.bookingId) {
    return `/bookings?bookingId=${notification.bookingId}`;
  }
  if (notification.listingId) {
    return `/listings/${notification.listingId}`;
  }
  return "/bookings";
}

function notificationLinkLabel(notification: Notification) {
  if (notification.bookingId) {
    return "Открыть заявку";
  }
  if (notification.listingId) {
    return "Открыть объявление";
  }
  return "Открыть раздел заявок";
}
