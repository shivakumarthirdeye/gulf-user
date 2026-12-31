import { getPublicServerData } from "@/services/serverApi";
import { getSearchCategory, CATEGORY_KEYS, isAdvertisementSearchSlug } from "./search.config";
import { getSearchQueryFromParams, normalizeLegacySearchFilters } from "./searchQuery";
import { SEARCH_PAGE_SIZE } from "./pagination";

// Use the same filters as the interactive search; URL country always wins.
export async function getInitialSearchResult({ category, searchParams = {}, country, language }) {
  const categoryKey = getSearchCategory(category || searchParams.category);
  const advertisements = isAdvertisementSearchSlug(category) || searchParams.tab === "advertisements";
  const dealers = categoryKey === CATEGORY_KEYS.DEALERS;
  const urlParams = new URLSearchParams(Object.entries(searchParams).filter(([, value]) => typeof value === "string"));
  normalizeLegacySearchFilters(urlParams, categoryKey);
  const params = Object.fromEntries(urlParams);
  for (const key of ["categoryId", "lang", "country", "countryIso", "model", "variant", "modelName", "variantName"]) delete params[key];
  params.category = categoryKey;
  params.limit = SEARCH_PAGE_SIZE;
  params.q = getSearchQueryFromParams(urlParams).trim();
  if (country) params.country = country.name;
  params.lang = language;
  let path = "/vehicle-listings/search";
  let query = params;
  if (dealers) {
    path = advertisements ? "/advertisements" : "/vehicle-listings/featured-dealers";
    query = advertisements ? {
      search: params.q, businessCategoryCode: params.businessCategoryCode,
      category: params.adPlacement, countryIso: country?.code.toUpperCase(),
      page: params.page, limit: SEARCH_PAGE_SIZE, lang: language,
    } : {
      q: params.q, businessCategory: params.businessCategory, country: params.country, city: params.city,
      page: params.page, limit: SEARCH_PAGE_SIZE, lang: language,
    };
  }
  const data = await getPublicServerData(path, { params: query, cache: "no-store" });
  if (!data || !Array.isArray(data.items)) throw new Error("Unable to load search results");
  return data;
}
