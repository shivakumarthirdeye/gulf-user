import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { getServerTranslator, getServerLanguage } from "@/i18n/serverLanguage";
import { getServerCountry } from "@/services/countryContext.server";
import { getInitialSearchResult } from "@/modules/search/searchApi.server";
import SearchPagination from "@/modules/search/SearchPagination";
import SearchPageSkeleton from "@/modules/search/SearchPageSkeleton";
import { getSearchFilters, parseSearchPage, searchPageAlternates, searchPageHref } from "@/modules/search/pagination";
import { countryAlternates, countryHref } from "@/utils/countryRouting";
import { SITE_URL } from "@/config/env";
import { getCanonicalCategoryLabel, getSearchCategory, getSearchCategoryPath, isAdvertisementSearchSlug } from "@/modules/search/search.config";
import { breadcrumbSchema, countryName, serializeSchema } from "@/modules/seo/metadata";
import SearchClient from "./SearchClient";
import { getPublicSeoSettingServer } from "@/modules/seo/api/seoApi.server";

const FALLBACK_TITLE = "Gulf In Cart – Buy & Sell Cars, Motorcycles in GCC";
const FALLBACK_DESCRIPTION =
  "Gulf In Cart is an automotive marketplace to buy and sell cars, motorcycles, commercial vehicles and heavy equipment across the Gulf region.";

const normalizeCategorySlug = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const categorySeoPageTypes = {
  cars: "categoryCars",
  car: "categoryCars",
  motorcycles: "categoryMotorcycles",
  motorcycle: "categoryMotorcycles",
  motercycles: "categoryMotorcycles",
  motercycle: "categoryMotorcycles",
  "commercial-vehicles": "categoryCommercialVehicles",
  "commercial-vehicle": "categoryCommercialVehicles",
  "heavy-equipment": "categoryHeavyEquipment",
  "heavy-equipments": "categoryHeavyEquipment",
  buggies: "categoryBuggies",
  buggy: "categoryBuggies",
  caravans: "categoryCaravans",
  caravan: "categoryCaravans",
  carvanas: "categoryCaravans",
  "special-number": "categorySpecialNumber",
  "special-numbers": "categorySpecialNumber",
  "showroom-and-dealer": "categoryShowroomDealer",
  "showroom-dealer": "categoryShowroomDealer",
  "showrooms-dealers": "categoryShowroomDealer",
  "showrooms-and-dealers": "categoryShowroomDealer",
  showroom: "categoryShowroomDealer",
  dealer: "categoryShowroomDealer",
  advertisement: "categoryAdvertisement",
  advertisements: "categoryAdvertisement",
};

const resolveCategorySeoPageType = async ({ params, searchParams } = {}) => {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const slug = normalizeCategorySlug(
    resolvedParams?.category ||
      resolvedSearchParams?.category ||
      (resolvedSearchParams?.tab === "advertisements" ? "advertisement" : ""),
  );

  return categorySeoPageTypes[slug] || "categoryCars";
};

const getSearchPath = (category) =>
  category ? getSearchCategoryPath(getSearchCategory(category), {
    tab: isAdvertisementSearchSlug(category) ? "advertisements" : undefined,
  }) : "/search";

async function SearchCategorySchema({ seoRequest, st }) {
  const seo = await seoRequest;
  if (!seo?.schemaType) return null;
  const schema = {
    "@context": "https://schema.org",
    "@type": seo.schemaType,
    name: seo.metaTitle || st(FALLBACK_TITLE),
    description: seo.metaDescription || st(FALLBACK_DESCRIPTION),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />;
}

export async function generateMetadata(props) {
  const { category } = (await props.params) || {};
  const query = (await props.searchParams) || {};
  const page = parseSearchPage(query.page);
  if (page === null) notFound();

  const [st, seo, country, language] = await Promise.all([
    getServerTranslator(),
    resolveCategorySeoPageType(props).then(getPublicSeoSettingServer),
    getServerCountry(),
    getServerLanguage(),
  ]);
  const filters = getSearchFilters(query);
  return {
    alternates: searchPageAlternates(SITE_URL, getSearchPath(category), country?.code || "bh", language, page, filters),
    ...(filters.size ? { robots: { index: false, follow: true } } : {}),
    title: seo?.metaTitle || (country ? `${st(FALLBACK_TITLE)} | ${st(country.name)}` : st(FALLBACK_TITLE)),
    description: seo?.metaDescription || (country ? `${st("Browse listings in")} ${st(country.name)}. ${st(FALLBACK_DESCRIPTION)}` : st(FALLBACK_DESCRIPTION)),
    keywords: seo?.keywords || undefined,
  };
}

export default async function SearchPage(props) {
  const [routeParams, query] = await Promise.all([props.params, props.searchParams]);
  const category = routeParams?.category;
  const searchParams = query || {};
  const page = parseSearchPage(searchParams.page);
  if (page === null) notFound();

  const [st, country, language] = await Promise.all([
    getServerTranslator(),
    getServerCountry(),
    getServerLanguage(),
  ]);
  const countryCode = country?.code || "bh";
  const searchPath = getSearchPath(category);
  const path = countryHref(searchPath, countryCode);
  const filters = getSearchFilters(searchParams);
  if (searchParams.page === "1") permanentRedirect(searchPageHref(path, filters, 1, language));

  return (
    <Suspense key={page} fallback={<SearchPageSkeleton />}>
      <SearchResults
        category={category}
        searchParams={searchParams}
        country={country}
        countryCode={countryCode}
        language={language}
        path={path}
        searchPath={searchPath}
        filters={filters}
        page={page}
        st={st}
      />
    </Suspense>
  );
}

async function SearchResults({ category, searchParams, country, countryCode, language, path, searchPath, filters, page, st }) {
  const seoRequest = resolveCategorySeoPageType({ params: { category }, searchParams }).then(getPublicSeoSettingServer);
  const initialResult = await getInitialSearchResult({ category, searchParams, country, language });
  const totalPages = initialResult.pagination.totalPages;
  if (page > 1 && page > totalPages) notFound();

  const homeHref = countryHref("/", countryCode, language);
  const categoryLabel = category
    ? st(isAdvertisementSearchSlug(category) ? "Advertisements" : getCanonicalCategoryLabel(getSearchCategory(category)))
    : "";
  const heading = categoryLabel
    ? `${categoryLabel} ${language === "ar" ? "في" : "in"} ${countryName(countryCode, language)}`
    : "";
  const breadcrumbs = categoryLabel ? breadcrumbSchema([
    { name: st("Home"), url: new URL(homeHref, SITE_URL).href },
    {
      name: categoryLabel,
      url: countryAlternates(SITE_URL, searchPath, language, countryCode).canonical,
    },
  ]) : null;
  return (
    <>
      <Suspense fallback={null}>
        <SearchCategorySchema seoRequest={seoRequest} st={st} />
      </Suspense>
      {breadcrumbs && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(breadcrumbs) }} />
      )}
      <SearchClient
        key={JSON.stringify([countryCode, category])}
        result={initialResult}
        homeHref={homeHref}
        categoryLabel={categoryLabel}
        heading={heading}
        pagination={
          <SearchPagination
            path={path}
            filters={filters}
            page={page}
            totalPages={totalPages}
            language={language}
            t={st}
          />
        }
      />
    </>
  );
}
