import { COUNTRY_ROUTES } from "@/utils/countryRouting";

// The site serves Bahrain until the visitor chooses a country.
export const DEFAULT_BLOG_COUNTRY = "Bahrain";

// Maps the selected country (from useLocation) to the country name the admin
// saves on each blog: "Bahrain", "Kuwait", "Oman", "Qatar", "Saudi Arabia",
// "United Arab Emirates".
export const getBlogCountryName = (country) => {
  const iso = String(country?.iso2 || "").toLowerCase();

  return COUNTRY_ROUTES.find(({ code }) => code === iso)?.name || null;
};