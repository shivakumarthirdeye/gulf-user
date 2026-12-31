// Keep this module dependency-free: shared by the proxy, server and browser.
export const COUNTRY_ROUTES = [
  { code: "ae", name: "United Arab Emirates" },
  { code: "sa", name: "Saudi Arabia" },
  { code: "bh", name: "Bahrain" },
  { code: "kw", name: "Kuwait" },
  { code: "om", name: "Oman" },
  { code: "qa", name: "Qatar" },
];  

export const COUNTRY_CATEGORIES = [
  "cars", "motorcycles", "commercial-vehicles", "heavy-equipment",
  "buggies", "caravans", "special-number", "showroom-and-dealer", "advertisement",
];

export const getRouteCountry = (pathname = "") =>
  COUNTRY_ROUTES.find(({ code }) => code === pathname.split("/")[1]) || null;

export const stripCountryPrefix = (pathname = "/") =>
  getRouteCountry(pathname) ? pathname.replace(/^\/[^/]+/, "") || "/" : pathname;

export const isBrowsePath = (pathname) =>
  pathname === "/" || pathname === "/search" || pathname.startsWith("/search/");

const isListingPath = (pathname) => /^\/listing\/[a-z0-9-]+\/?$/i.test(pathname);

export const usesUrlLanguage = (pathname) =>
  isBrowsePath(stripCountryPrefix(pathname)) || isListingPath(pathname);

export function listingHref(href, language) {
  if (typeof href !== "string" || !isListingPath(href.split(/[?#]/, 1)[0])) return href;
  const url = new URL(href, "https://routing.invalid");
  if (language === "ar") url.searchParams.set("lang", "ar");
  else url.searchParams.delete("lang");
  return `${url.pathname}${url.search}${url.hash}`;
}

// Unprefixed browsing serves Bahrain until the visitor chooses a country.
export const getBrowseCountry = (pathname = "/") =>
  getRouteCountry(pathname) || (isBrowsePath(pathname) ? getRouteCountry("/bh") : null);

export function countryBrowseHref(pathname, search, countryCode) {
  const query = new URLSearchParams(search);
  for (const key of ["country", "countryIso", "city", "page"]) query.delete(key);
  return countryHref(`${stripCountryPrefix(pathname)}${query.size ? `?${query}` : ""}`, countryCode);
}

export function countryHref(href, countryCode, language = "en") {
  if (typeof href !== "string" || !href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://routing.invalid");
  // Explicit country links and all detail/account URLs keep their identity.
  if (getRouteCountry(url.pathname) || !isBrowsePath(url.pathname)) return href;
  const country = COUNTRY_ROUTES.find(({ code }) => code === String(countryCode || "").toLowerCase());
  if (country) url.pathname = `/${country.code}${url.pathname === "/" ? "" : url.pathname}`;
  if (language === "ar") url.searchParams.set("lang", "ar");
  return `${url.pathname}${url.search}${url.hash}`;
}

// Use the configured site origin and keep only the canonical route's pathname.
export function cleanCanonicalUrl(siteUrl, path = "/", language = "en") {
  const url = new URL(siteUrl);
  if (url.hostname === "gulfincart.com") url.hostname = "www.gulfincart.com";
  url.pathname = String(path).split(/[?#]/, 1)[0] || "/";
  url.search = "";
  url.hash = "";
  if (language === "ar") url.searchParams.set("lang", "ar");
  return url.href;
}

export function countryAlternates(siteUrl, path = "/", language = "en", countryCode) {
  const urlFor = (code, lang) => cleanCanonicalUrl(siteUrl, `/${code}${path === "/" ? "" : path}`, lang);
  return {
    canonical: urlFor(countryCode || "bh", language),
    languages: {
      ...Object.fromEntries(COUNTRY_ROUTES.flatMap(({ code }) => [
        [`en-${code.toUpperCase()}`, urlFor(code, "en")],
        [`ar-${code.toUpperCase()}`, urlFor(code, "ar")],
      ])),
      "x-default": urlFor("bh", "en"),
    },
  };
}

// Public crawlers must see noindex; robots.txt must not block these pages.
export function isPrivateSeoPath(pathname = "/") {
  const path = stripCountryPrefix(pathname);
  return /^\/(login|register|verify-email|profile|saved|compare|my-listings|list-a-vehicle|bulk-listing|payment|dashboard|wallet)(\/|$)/.test(path)
    || /^\/become-a-dealer\/setup(\/|$)/.test(path);
}
