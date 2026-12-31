const PENDING_SAVED_VEHICLE_KEY = "gulfincart.pendingSavedVehicle";

export const setPendingSavedVehicle = (listingId, returnTo = "/") => {
  if (typeof window === "undefined" || !listingId) return;

  window.localStorage.setItem(
    PENDING_SAVED_VEHICLE_KEY,
    JSON.stringify({ listingId, returnTo }),
  );
};

export const consumePendingSavedVehicle = () => {
  if (typeof window === "undefined") return null;

  const rawValue = window.localStorage.getItem(PENDING_SAVED_VEHICLE_KEY);

  if (!rawValue) return null;

  window.localStorage.removeItem(PENDING_SAVED_VEHICLE_KEY);

  try {
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
};
