"use client";

import { useEffect, useState } from "react";

import {
  getMyNotificationsApi,
  markNotificationReadApi,
} from "@/modules/notifications/api/notificationApi";
import {
  getNotificationVisual,
  timeAgo,
} from "@/modules/notifications/notificationDisplay";
import { useLanguage } from "@/context/LanguageContext";

const NotificationsPage = () => {
  const { language, st } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);

    try {
      const result = await getMyNotificationsApi({
        category: "all",
        limit: 50,
      });

      setNotifications(result?.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timerId = window.setTimeout(loadNotifications, 0);

    return () => window.clearTimeout(timerId);
  }, []);

  const handleOpenNotification = async (notification) => {
    if (!notification.readAt) {
      await markNotificationReadApi(notification._id);
      setNotifications((items) =>
        items.map((item) =>
          item._id === notification._id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );
    }

    if (notification.link) {
      window.location.assign(notification.link);
    }
  };

  return (
    <section className="min-w-0 pt-1">
      <div className="mb-3">
        <div>
          <h1 className="text-lg font-bold leading-tight text-slate-950">
            {st("Notifications")}
          </h1>
          <p className="mt-1 text-xs font-medium leading-none text-slate-500">
            {st("View All Notifications")}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        {notifications.map((notification) => {
          const visual = getNotificationVisual(notification.type);
          const Icon = visual.icon;
          const isUnread = !notification.readAt;

          return (
            <button
              type="button"
              key={notification._id}
              onClick={() => handleOpenNotification(notification)}
              className="grid min-h-[64px] w-full grid-cols-[32px_1fr_10px] items-start gap-2.5 bg-white px-3 py-3 text-left transition hover:bg-slate-50"
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${visual.className}`}>
                <Icon size={16} strokeWidth={2} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold leading-tight text-slate-950">
                  {notification.title}
                </span>
                <span className="mt-1 block text-[11px] font-medium leading-snug text-slate-500">
                  {notification.body}
                </span>
                <span className="mt-1.5 block text-[10px] font-medium text-slate-400">
                  {timeAgo(notification.createdAt, language)}
                </span>
              </span>

              <span
                className={`mt-1.5 h-2 w-2 rounded-full ${
                  isUnread ? "bg-blue-600" : "bg-transparent"
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}

        {!loading && !notifications.length ? (
          <div className="bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-slate-950">{st("No notifications yet")}</p>
            <p className="mt-2 text-sm text-slate-500">
              {st("Updates about listings, enquiries, payments, and subscriptions will appear here.")}
            </p>
          </div>
        ) : null}

        {loading ? (
          <div className="bg-white px-6 py-16 text-center text-sm font-semibold text-slate-400">
            {st("Loading notifications...")}
          </div>
        ) : null}
      </div>
    </section>
  );
};

export default NotificationsPage;
