import { CATEGORY_KEYS } from "@/modules/search/search.config";

export const getBrandName = (listing) =>
  listing?.vehicleInfo?.brand?.name || listing?.vehicleInfo?.brandOther || "";
export const getModelName = (listing) =>
  listing?.vehicleInfo?.catalogModel?.name || listing?.vehicleInfo?.catalogModelOther || "";

export const getCategoryKey = (listing) => {
  const formType = String(
    listing?.category?.vehicleFormType || "",
  ).toUpperCase();
  const name = String(listing?.category?.name || "").toLowerCase();

  if (formType === "SPECIAL_NUMBER" || name.includes("special number"))
    return "SPECIAL_NUMBER";
  if (
    formType === "CARAVAN" ||
    name.includes("caravan") ||
    name.includes("carvaan")
  )
    return "CARAVAN";
  if (formType === "BUGGY" || name.includes("buggy")) return "BUGGY";
  if (formType.includes("HEAVY") || name.includes("equipment"))
    return "HEAVY_EQUIPMENT";
  if (
    formType.includes("MOTOR") ||
    name.includes("motercycle") ||
    name.includes("motorcycle")
  )
    return "MOTORBIKE";
  if (formType.includes("COMMERCIAL") || name.includes("commercial"))
    return "COMMERCIAL";
  return "CAR";
};

export const getSearchCategoryKey = (categoryKey) => {
  if (categoryKey === "SPECIAL_NUMBER") return CATEGORY_KEYS.SPECIAL_NUMBER;
  if (categoryKey === "CARAVAN") return CATEGORY_KEYS.CARAVAN;
  if (categoryKey === "BUGGY") return CATEGORY_KEYS.BUGGY;
  if (categoryKey === "HEAVY_EQUIPMENT") return CATEGORY_KEYS.HEAVY;
  if (categoryKey === "MOTORBIKE") return CATEGORY_KEYS.BIKES;
  if (categoryKey === "COMMERCIAL") return CATEGORY_KEYS.COMMERCIAL;
  return CATEGORY_KEYS.CARS;
};

export const getTitle = (listing) => {
  const info = listing?.vehicleInfo || {};

  if (getCategoryKey(listing) === "SPECIAL_NUMBER" && info.plateNumber) {
    return info.title || `Premium VIP Number ${info.plateNumber}`;
  }

  return (
    info.title ||
    [
      info.manufacturingYear,
      getBrandName(listing),
      getModelName(listing),
      info.variantTrim,
    ]
      .filter(Boolean)
      .join(" ") ||
    "Listing details"
  );
};
