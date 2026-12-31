import axios from "axios";
import { findServiceCountryByIso, getDefaultCityForCountry } from "@/constants/serviceLocations";

export const detectServiceLocation = async () => {
  const response = await axios.get("https://ipapi.co/json/", { timeout: 5000 });
  const data = response.data;
  const country = findServiceCountryByIso(data.country_code || data.countryCode || "");
  if (!country || data.error) return null;
  // Our service cities include governorates/provinces, so also match IP region.
  const normalize = (value) => String(value || "").trim().toLowerCase();
  const city = [data.city, data.region].map((name) =>
    country.cities.find((item) => normalize(item.name) === normalize(name)),
  ).find(Boolean) || getDefaultCityForCountry(country);
  return { country, city };
};
