import { STORAGE_KEYS } from "@/constants/storageKeys";

const isBrowser = () => typeof window !== "undefined";
const cookieMaxAgeSeconds = 60 * 60 * 24 * 365;

export const getStoredServiceLocation = () => {
  if (!isBrowser()) return null;

  try {
    const storedValue = window.localStorage.getItem(STORAGE_KEYS.SERVICE_LOCATION);

    return storedValue ? JSON.parse(storedValue) : null;
  } catch {
    return null;
  }
};

export const setStoredServiceLocation = (location) => {
  if (!isBrowser() || !location) return;

  window.localStorage.setItem(
    STORAGE_KEYS.SERVICE_LOCATION,
    JSON.stringify(location)
  );
  window.document.cookie = `${STORAGE_KEYS.SERVICE_LOCATION_COOKIE}=${encodeURIComponent(
    JSON.stringify(location)
  )}; path=/; max-age=${cookieMaxAgeSeconds}; samesite=lax`;
};

export const removeStoredServiceLocation = () => {
  if (!isBrowser()) return;

  window.localStorage.removeItem(STORAGE_KEYS.SERVICE_LOCATION);
  window.document.cookie = `${STORAGE_KEYS.SERVICE_LOCATION_COOKIE}=; path=/; max-age=0; samesite=lax`;
};
