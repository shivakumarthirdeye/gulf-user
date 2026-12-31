import apiClient from "@/services/apiClient"; // adjust to your gulf-user apiClient path
import { getBrowseCountry } from "@/utils/countryRouting";
import { getSeoCountryIso } from "../seoCountry";
import { withLanguageParam } from "@/i18n/language";

export const getPublicSeoSetting = (pageType, countryIso) => {
  const country = countryIso === undefined && typeof window !== "undefined"
    ? getBrowseCountry(window.location.pathname)?.code : countryIso;
  return apiClient
    .get(`/seo/${pageType}`, { params: withLanguageParam({ countryIso: getSeoCountryIso(country) }) })
    .then((res) => res.data.data)
    .catch(() => null);
};

export const getDetailSeoCountry = async (resource) => {
  if (!/^\/(listing|seller)\/[a-zA-Z0-9-]+$/.test(resource)) return "";
  const [, type, id] = resource.split("/");
  const path = type === "listing" ? `/vehicle-listings/public/${id}` : `/vehicle-listings/sellers/${id}`;
  const response = await apiClient.get(path, { params: { lang: "en" } });
  const payload = response.data?.data;
  const entity = type === "seller" ? payload?.seller || payload : payload;
  return getSeoCountryIso(type === "seller" ? entity?.countryIso || entity?.location?.country : entity?.location?.country);
};
