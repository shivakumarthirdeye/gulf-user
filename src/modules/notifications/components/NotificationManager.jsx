"use client";

import { useCallback, useEffect, useState } from "react";

import {
  loadFirebaseClientMessaging,
  isFirebaseClientConfigured,
} from "@/lib/firebaseClient";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useToast } from "@/context/ToastContext";
import {
  registerNotificationTokenApi,
  revokeNotificationTokenApi,
} from "../api/notificationApi";

const TOKEN_STORAGE_KEY = "gulfNotificationFcmToken";
const BROWSER_ID_STORAGE_KEY = "gulfNotificationBrowserId";

const getNotificationPermission = () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  return Notification.permission;
};

const getBrowserId = () => {
  const existingBrowserId = window.localStorage.getItem(BROWSER_ID_STORAGE_KEY);

  if (existingBrowserId) {
    return existingBrowserId;
  }

  const nextBrowserId =
    window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

  window.localStorage.setItem(BROWSER_ID_STORAGE_KEY, nextBrowserId);

  return nextBrowserId;
};

const getStoredToken = () => {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(TOKEN_STORAGE_KEY) || "";
};

const canUseNotifications = () => {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    isFirebaseClientConfigured
  );
};

const NotificationManager = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();

  const [permission, setPermission] = useState(getNotificationPermission);
  const [, setToken] = useState(getStoredToken);
  const [isRegistering, setIsRegistering] = useState(false);

  const registerToken = useCallback(
    async ({ requestPermission = false } = {}) => {
      if (!canUseNotifications()) {
        return null;
      }

      setIsRegistering(true);

      try {
        let nextPermission = Notification.permission;

        if (requestPermission && nextPermission === "default") {
          nextPermission = await Notification.requestPermission();
        }

        setPermission(nextPermission);

        if (nextPermission === "denied") {
          await revokeNotificationTokenApi({
            token: getStoredToken(),
            browserId: getBrowserId(),
          });
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken("");
          return null;
        }

        if (nextPermission !== "granted") {
          return null;
        }

        const registration = await navigator.serviceWorker.register(
          "/firebase-messaging-sw.js"
        );
        await registration.update().catch(() => {});

        const client = await loadFirebaseClientMessaging();

        if (!client) {
          return null;
        }

        const nextToken = await client.getToken(client.messaging, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
          serviceWorkerRegistration: registration,
        });

        if (!nextToken) {
          return null;
        }

        const browserId = getBrowserId();

        await registerNotificationTokenApi({
          token: nextToken,
          browserId,
          permission: nextPermission,
        });

        window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
        setToken(nextToken);

        return nextToken;
      } catch {
        return null;
      } finally {
        setIsRegistering(false);
      }
    },
    []
  );

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      registerToken();
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isAuthenticated, isLoading, registerToken]);

  useEffect(() => {
    if (!canUseNotifications() || permission !== "default" || isRegistering) {
      return undefined;
    }

    const requestOnFirstInteraction = () => {
      registerToken({ requestPermission: true });
    };

    const options = {
      capture: true,
      once: true,
      passive: true,
    };

    window.addEventListener("click", requestOnFirstInteraction, options);
    window.addEventListener("touchstart", requestOnFirstInteraction, options);
    window.addEventListener("keydown", requestOnFirstInteraction, options);

    return () => {
      window.removeEventListener("click", requestOnFirstInteraction, options);
      window.removeEventListener("touchstart", requestOnFirstInteraction, options);
      window.removeEventListener("keydown", requestOnFirstInteraction, options);
    };
  }, [isRegistering, permission, registerToken]);

  useEffect(() => {
    if (permission !== "granted" || !canUseNotifications()) return undefined;

    let unsubscribe = null;
    let isCancelled = false;

    const listenForForegroundMessages = async () => {
      const client = await loadFirebaseClientMessaging();

      if (!client || isCancelled) {
        return;
      }

      if (window.__gulfNotificationOnMessageUnsubscribe) {
        window.__gulfNotificationOnMessageUnsubscribe();
      }

      unsubscribe = client.onMessage(client.messaging, (payload) => {
        const title = payload.notification?.title || payload.data?.title || "Notification";
        const body = payload.notification?.body || payload.data?.body || "You have a new update.";

        showToast(`${title}: ${body}`, "success", 5000);
      });
      window.__gulfNotificationOnMessageUnsubscribe = unsubscribe;
    };

    listenForForegroundMessages().catch(() => {});

    return () => {
      isCancelled = true;

      if (
        unsubscribe &&
        window.__gulfNotificationOnMessageUnsubscribe === unsubscribe
      ) {
        unsubscribe();
        window.__gulfNotificationOnMessageUnsubscribe = null;
      }
    };
  }, [permission, showToast]);

  return null;
};

export default NotificationManager;
