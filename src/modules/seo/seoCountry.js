import { COUNTRY_ROUTES } from "@/utils/countryRouting";

export function getSeoCountryIso(value) {
  const token = String(value || "").trim().toLowerCase();
  if (token === "uae") return "AE";
  if (token === "ksa") return "SA";
  return COUNTRY_ROUTES.find(({ code, name }) => code === token || name.toLowerCase() === token)?.code.toUpperCase() || "";
}
