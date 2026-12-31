"use client";

export const COMPARE_STORAGE_KEY = "gic_compare_listings";
export const COMPARE_CHANGED_EVENT = "gic_compare_changed";
export const MAX_COMPARE_ITEMS = 3;

const normalizeItem = (item = {}) => ({
  id: String(item.id || item._id || ""),
  categoryId: String(item.categoryId || item.category?._id || item.category || ""),
  categoryName: item.categoryName || item.category?.name || "",
  vehicleFormType: item.vehicleFormType || item.category?.vehicleFormType || "",
  title: item.title || "Listing",
  image:
    item.image?.url ||
    item.image ||
    item.media?.featuredImage?.url ||
    item.media?.images?.[0]?.url ||
    "",
});

const notifyCompareChange = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COMPARE_CHANGED_EVENT));
};

export const getCompareItems = () => {
  if (typeof window === "undefined") return [];

  try {
    const rawValue = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    const parsed = JSON.parse(rawValue || "[]");

    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeItem)
      .filter((item) => item.id && item.categoryId)
      .slice(0, MAX_COMPARE_ITEMS);
  } catch {
    return [];
  }
};

export const saveCompareItems = (items) => {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    COMPARE_STORAGE_KEY,
    JSON.stringify(items.map(normalizeItem).slice(0, MAX_COMPARE_ITEMS)),
  );
  notifyCompareChange();
};

export const addCompareItem = (item) => {
  const nextItem = normalizeItem(item);
  const current = getCompareItems();

  if (!nextItem.id || !nextItem.categoryId) {
    return {
      ok: false,
      message: "Vehicle category is missing. Please try another listing.",
      items: current,
    };
  }

  if (current.some((selected) => selected.id === nextItem.id)) {
    return {
      ok: true,
      message: "Vehicle is already selected for comparison.",
      items: current,
    };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    return {
      ok: false,
      message: "You can compare maximum 3 vehicles at a time.",
      items: current,
    };
  }

  const selectedCategoryId = current[0]?.categoryId;

  if (selectedCategoryId && selectedCategoryId !== nextItem.categoryId) {
    return {
      ok: false,
      message: "Only vehicles from the same category can be compared.",
      items: current,
    };
  }

  const nextItems = [...current, nextItem];
  saveCompareItems(nextItems);

  return {
    ok: true,
    message: "Vehicle added for comparison.",
    items: nextItems,
  };
};

export const removeCompareItem = (vehicleId) => {
  const nextItems = getCompareItems().filter((item) => item.id !== String(vehicleId));
  saveCompareItems(nextItems);
  return nextItems;
};

export const clearCompareItems = () => {
  saveCompareItems([]);
};

export const getCompareIds = () => getCompareItems().map((item) => item.id);
