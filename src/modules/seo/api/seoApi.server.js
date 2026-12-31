// src/modules/seo/api/seoApi.server.js
//
// Use this ONLY in Server Components (generateMetadata, server page
// components). It uses plain fetch instead of the axios `apiClient`,
// because apiClient's request interceptor calls getAccessToken() from
// tokenStorage.js, which reads localStorage/cookies — those don't exist
// during server rendering and will break or no-op there.
//
// The client-side getPublicSeoSetting() in seoApi.js is still fine to
// keep for any client components that need SEO data after mount.

import { API_BASE_URL } from "@/config/env";
import { cache } from "react";
import { headers } from "next/headers";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { getServerCountry } from "@/services/countryContext.server";
import { getInitialPublicSeller } from "@/modules/vehicleListing/api/publicSeller.server";
import { getSeoCountryIso } from "../seoCountry";

export const getRequestSeoCountry = cache(async () => {
  const routeCountry = await getServerCountry();
  if (routeCountry) return routeCountry.code.toUpperCase();
  // Detail URLs intentionally have no country prefix. Resolve their SEO from
  // the listing/seller itself, including sitewide schema in the root layout.
  const resource = (await headers()).get("x-gic-seo-resource");
  if (!resource || !/^\/(listing|seller)\/[a-zA-Z0-9-]+$/.test(resource)) return "";
  const [, type, id] = resource.split("/");
  try {
    if (type === "seller") {
      const { data } = await getInitialPublicSeller(id, await getServerLanguage());
      // Seller location fields are identical in both API languages.
      const seller = data?.seller || data;
      return getSeoCountryIso(seller?.countryIso || seller?.location?.country);
    }
    const response = await fetch(`${API_BASE_URL}/vehicle-listings/public/${id}`, { next: { revalidate: 60 } });
    if (!response.ok) return "";
    const payload = await response.json();
    return getSeoCountryIso(payload?.data?.location?.country);
  } catch {
    return "";
  }
});

const fetchPublicSeoSetting = cache(async (pageType, language = "en", countryIso = "") => {
  const query = new URLSearchParams({ lang: language });
  if (countryIso) query.set("countryIso", countryIso);

  try {
    const res = await fetch(`${API_BASE_URL}/seo/${pageType}?${query}`, {
      // Admin saves should be visible on the next page request. React cache
      // still deduplicates metadata/schema reads within the same request.
      cache: "no-store",
    });

    if (!res.ok) return null;

    const json = await res.json();
    return json.data; // matches your ApiResponse shape: { success, message, data }
  } catch (err) {
    console.error("[SEO] Failed to fetch public SEO setting:", err);
    return null;
  }
});

export async function getPublicSeoSettingServer(pageType, countryIso) {
  const language = await getServerLanguage();
  const country = countryIso === undefined ? await getRequestSeoCountry() : getSeoCountryIso(countryIso);
  return fetchPublicSeoSetting(pageType, language, country);
}
