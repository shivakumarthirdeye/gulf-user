import { countryAlternates } from "../../utils/countryRouting.js";

// Complete rows in the two-, three-, and four-column results grids.
export const SEARCH_PAGE_SIZE = 24;

export function parseSearchPage(value) {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;

  const page = Number(value);
  return Number.isSafeInteger(page * SEARCH_PAGE_SIZE) ? page : null;
}

export function getSearchFilters(searchParams) {
  const filters = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (["page", "lang", "limit", "country", "countryIso", "random"].includes(key)) continue;
    if (/^(utm_|gclid$|fbclid$|msclkid$)/i.test(key)) continue;
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (entry) filters.append(key, entry);
    }
  }
  filters.sort();
  return filters;
}

export function searchPageHref(path, filters, page, language) {
  const query = new URLSearchParams(filters);
  if (page > 1) query.set("page", String(page));
  if (language === "ar") query.set("lang", "ar");
  return query.size ? `${path}?${query}` : path;
}

export function searchPageAlternates(siteUrl, path, countryCode, language, page, filters) {
  const base = countryAlternates(siteUrl, path, language, countryCode);
  const urlFor = (lang) => new URL(
    searchPageHref(`/${countryCode}${path}`, filters, page, lang),
    base.canonical,
  ).href;

  if (filters.size) return { canonical: urlFor(language) };
  if (page === 1) return base;

  // Inventory and page counts differ by country. Both languages share this country's inventory.
  const region = countryCode.toUpperCase();
  return {
    canonical: urlFor(language),
    languages: {
      [`en-${region}`]: urlFor("en"),
      [`ar-${region}`]: urlFor("ar"),
    },
  };
}

export function getVisibleSearchPages(page, totalPages) {
  const firstNearby = Math.max(1, Math.min(page - 1, totalPages - 2));
  const lastNearby = Math.min(firstNearby + 2, totalPages);
  return [...new Set([1, firstNearby, firstNearby + 1, lastNearby, totalPages])]
    .filter((number) => number <= totalPages)
    .sort((left, right) => left - right);
}
