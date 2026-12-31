import { getServerTranslator, getServerLanguage } from "@/i18n/serverLanguage";
import { breadcrumbSchema, countryIso, listingMetadata, listingSchema, serializeSchema } from "@/modules/seo/metadata";
// src/app/(main)/listing/[listingId]/page.js
// Keep this a Server Component so Next.js can render listing metadata.
// All interactive UI lives in ./DetailPage.jsx (a Client Component).

import DetailPage from "./DetailPage";
import { getPublicSeoSettingServer } from "@/modules/seo/api/seoApi.server";
import { API_BASE_URL, SITE_URL } from "@/config/env";
import { getServiceCountryCurrency } from "@/constants/serviceLocations";
import { permanentRedirect } from "next/navigation";
import { buildListingPath, extractObjectIdFromSlug } from "@/utils/seoSlug";
import { cleanCanonicalUrl, countryHref, listingHref } from "@/utils/countryRouting";

import { getCategoryKey, getSearchCategoryKey, getTitle } from "@/modules/vehicleListing/listingIdentity";
import { getSearchCategoryPath, searchCategories } from "@/modules/search/search.config";

const FALLBACK_TITLE = "Vehicle Listing – GulfInCart";
const FALLBACK_DESCRIPTION =
  "Browse verified vehicle and equipment listings on GulfInCart, the Gulf region's trusted marketplace.";

/**
 * Load the public listing for metadata, canonical redirects and structured data.
 * If the lookup fails, metadata uses the configured or built-in fallback.
 */
async function getPublicListing(listingId, language) {
  try {
    const languageQuery = language === "ar" ? "?lang=ar" : "";
    const response = await fetch(
      `${API_BASE_URL}/vehicle-listings/public/${encodeURIComponent(extractObjectIdFromSlug(listingId))}${languageQuery}`,
      {
        cache: "no-store",
      }
    );

    if (!response.ok) return null;

    const payload = await response.json();
    return payload?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const [{ listingId }, language, st] = await Promise.all([
    params, getServerLanguage(), getServerTranslator(),
  ]);

  const [listing, seo] = await Promise.all([
    getPublicListing(listingId, language),
    getPublicSeoSettingServer("vehicle"),
  ]);

  const metadata = listingMetadata(listing, language);
  const listingTitle = metadata.name;
  const listingDescription = metadata.description;
  const title = listingTitle
    ? metadata.title
    : seo?.metaTitle || st(FALLBACK_TITLE);

  const description =
    listingDescription || seo?.metaDescription || st(FALLBACK_DESCRIPTION);
  const canonicalPath = buildListingPath(listing) || `/listing/${listingId}`;
  const languages = {
    en: cleanCanonicalUrl(SITE_URL, canonicalPath, "en"),
    ar: cleanCanonicalUrl(SITE_URL, canonicalPath, "ar"),
  };

  return {
    title,
    description,
    keywords: seo?.keywords || undefined,
    alternates: {
      canonical: languages[language],
      ...(listing ? { languages } : {}),
    },
  };
}

export default async function ListingDetailPage({ params }) {
  const [{ listingId }, language, st] = await Promise.all([
    params, getServerLanguage(), getServerTranslator(),
  ]);
  const listing = await getPublicListing(listingId, language);
  const canonicalPath = buildListingPath(listing);
  if (canonicalPath && canonicalPath !== `/listing/${listingId}`) {
    permanentRedirect(listingHref(canonicalPath, language));
  }
  if (!listing) return <DetailPage />;

  const countryCode = countryIso(listing.location?.country);
  const category = getCategoryKey(listing);
  const searchCategory = getSearchCategoryKey(category);
  const home = countryHref("/", countryCode || "BH", language);
  const categoryPath = countryHref(getSearchCategoryPath(searchCategory), countryCode || "BH", language);
  const categoryLabel = st(searchCategories[searchCategory].label);
  const name = getTitle(listing);
  const url = cleanCanonicalUrl(SITE_URL, canonicalPath || `/listing/${listingId}`, language);
  const breadcrumbs = breadcrumbSchema([
    { name: st("Home"), url: new URL(home, SITE_URL).href },
    { name: categoryLabel, url: new URL(categoryPath, SITE_URL).href },
    { name, url },
  ]);
  const vehicle = listingSchema(listing, {
    url, name, category,
    currency: countryCode && getServiceCountryCurrency(countryCode),
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(vehicle) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(breadcrumbs) }} />
      <DetailPage breadcrumbLinks={{ home, category: categoryPath, categoryLabel }} />
    </>
  );
}
