import { STORAGE_KEYS } from "@/constants/storageKeys";

const isBrowser = () => typeof window !== "undefined";

export const getAccessToken = () => {
  if (!isBrowser()) return null;

  return window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
};

export const setAccessToken = (token) => {
  if (!isBrowser() || !token) return;

  window.localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
  window.localStorage.removeItem(STORAGE_KEYS.AUTH_LOGGED_OUT);
};

export const removeAccessToken = () => {
  if (!isBrowser()) return;

  window.localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
};

export const markLoggedOut = () => {
  if (!isBrowser()) return;

  window.localStorage.setItem(STORAGE_KEYS.AUTH_LOGGED_OUT, "true");
};

export const clearLoggedOutMarker = () => {
  if (!isBrowser()) return;

  window.localStorage.removeItem(STORAGE_KEYS.AUTH_LOGGED_OUT);
};

export const wasLoggedOut = () => {
  if (!isBrowser()) return false;

  return window.localStorage.getItem(STORAGE_KEYS.AUTH_LOGGED_OUT) === "true";
};
