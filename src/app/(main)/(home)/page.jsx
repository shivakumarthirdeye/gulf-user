import { Suspense } from "react";
import { HomeDataSkeleton, HomeSkeleton } from "@/components/sections/HomeSkeleton";
import { countryName, websiteSchema, serializeSchema } from "@/modules/seo/metadata";
import LocalizedText from "@/components/i18n/LocalizedText";
import { getServerTranslator, getServerLanguage } from "@/i18n/serverLanguage";
import { getServerCountry } from "@/services/countryContext.server";
import { countryAlternates } from "@/utils/countryRouting";
import { API_BASE_URL, API_WITH_CREDENTIALS, SITE_URL } from "@/config/env";
import Image from "next/image";
import Link from "@/components/common/CountryLink";
import localFont from "next/font/local";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  Globe,
  Medal,
  MessageCircle,
  SearchCheck,
  Settings,
  Shield,
  Star,
  Zap,
} from "lucide-react";

import MarketplaceCard from "@/components/cards/MarketplaceCard";
import DealerCard from "@/components/cards/DealerCard";
import HomeAdBanner from "@/components/sections/HomeAdBanner";
import BecomeDealerBanner from "@/components/sections/BecomeDealerBanner";
import HomeHeroSlider from "@/components/sections/HomeHeroSlider";
import HomeSearchForm from "@/components/sections/HomeSearchForm";
import HomeStatsSection from "@/components/sections/HomeStatsSection";
import RecentlyViewedSection from "@/components/sections/RecentlyViewedSection";
import CategoryTypeExplorer from "@/components/sections/CategoryTypeExplorer";
import SectionHeader from "@/components/sections/SectionHeader";
import SuccessStoriesSection from "@/components/sections/SuccessStoriesSection";
import LatestBlogsSection from "@/modules/blog/components/LatestBlogsSection";
import {
  formatServicePrice,
  getServiceCountryCurrencyByName,
} from "@/constants/serviceLocations";
import { getPublicServerData } from "@/services/serverApi";
import { getPublicSeoSettingServer } from "@/modules/seo/api/seoApi.server";
import { translateStaticText } from "@/i18n/staticTranslations";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import {
  buildCategorySearchHref,
  CATEGORY_KEYS,
} from "@/modules/search/search.config";
import { getUiAssetUrl } from "@/utils/uiAssets";

export const dynamic = "force-dynamic";
export const fetchCache = "default-no-store";
export const revalidate = 0;

const inter = localFont({
  src: "../../fonts/Inter-Variable.ttf",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

const FALLBACK_TITLE = "Gulf In Cart – Buy & Sell Cars, Motorcycles in GCC";
const FALLBACK_DESCRIPTION =
  "Gulf In Cart is an automotive marketplace to buy and sell cars, motorcycles, commercial vehicles and heavy equipment across the Gulf region.";
const HOME_SECTION_CARD_LIMIT = 8;
const HOME_SECTION_RANDOM_POOL_LIMIT = 24;
const HOME_NO_STORE_FETCH = { cache: "no-store" };
const HOME_AD_ROTATE_MS = 12000;
const HOME_CARD_SCROLLER_WRAP_CLASS =
  "relative -me-[var(--site-gutter)] pe-[var(--site-gutter)] sm:me-0 sm:pe-0";
const HOME_CARD_SCROLLER_CLASS =
  "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 pe-2 scrollbar-none sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 sm:pe-0 md:grid-cols-3 lg:grid-cols-4";
const HOME_SCROLL_CARD_CLASS =
  "h-full shrink-0 basis-[calc(100%-40px)] snap-start sm:basis-auto";

const createStaticTranslator =
  (language = "en") =>
  (text) =>
    translateStaticText(language, text);

const shuffleItems = (items = []) =>
  [...items]
    .map((item) => ({ item, rank: Math.random() }))
    .sort((first, second) => first.rank - second.rank)
    .map(({ item }) => item);

/**
 * SEO metadata for the Homepage, sourced from the SEO admin panel's
 * "Homepage" tab (pageType: "homepage"). Falls back to sensible
 * defaults if no SEO record exists yet.
 */
export async function generateMetadata() {
  const st = await getServerTranslator();
  const seo = await getPublicSeoSettingServer("homepage");

  const country = await getServerCountry();
  const language = await getServerLanguage();
  return {
    alternates: countryAlternates(SITE_URL, "/", language, country?.code),
    title:
      seo?.metaTitle ||
      (country
        ? `${st(FALLBACK_TITLE)} | ${st(country.name)}`
        : st(FALLBACK_TITLE)),
    description:
      seo?.metaDescription ||
      (country
        ? `${st("Find vehicles and equipment in")} ${st(country.name)}. ${st(FALLBACK_DESCRIPTION)}`
        : st(FALLBACK_DESCRIPTION)),
    keywords: seo?.keywords || undefined,
  };
}

const s3CategoryBase = getUiAssetUrl("ui/home/categories");

const quickSearches = [
  {
    label: "Toyota",
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS, { q: "Toyota" }),
  },
  {
    label: "Mercedes",
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS, { q: "Mercedes" }),
  },
  {
    label: "Lexus",
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS, { q: "Lexus" }),
  },
  {
    label: "Nissan",
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS, { q: "Nissan" }),
  },
  {
    label: "BMW",
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS, { q: "BMW" }),
  },
  {
    label: "Volvo",
    href: buildCategorySearchHref(CATEGORY_KEYS.HEAVY, { q: "Volvo" }),
  },
];

const categories = [
  {
    title: "Cars",
    count: "18,240+ listings",
    image: `${s3CategoryBase}/cars.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.CARS),
  },
  {
    title: "Motorcycles",
    count: "4,180+ listings",
    image: `${s3CategoryBase}/bike.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.BIKES),
  },
  {
    title: "Commercial Vehicles",
    count: "3,760+ listings",
    image: `${s3CategoryBase}/commercial-vehicle.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.COMMERCIAL),
  },
  {
    title: "Heavy Equipment",
    count: "2,430+ listings",
    image: `${s3CategoryBase}/heavy-equipment.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.HEAVY),
  },

  {
    title: "Buggies",
    count: "690+ listings",
    image: `${s3CategoryBase}/buggy.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.BUGGY),
  },
  {
    title: "Caravans",
    count: "530+ listings",
    image: `${s3CategoryBase}/carvaan.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.CARAVAN),
  },
  {
    title: "Special Numbers",
    count: "1,120+ listings",
    image: `${s3CategoryBase}/special_number.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.SPECIAL_NUMBER),
  },
  {
    title: "Showrooms & Dealers",
    count: "850+ verified",
    image: `${s3CategoryBase}/showroom-and-dealer.webp`,
    href: buildCategorySearchHref(CATEGORY_KEYS.DEALERS),
  },
];

const fallbackHomeAds = [
  {
    title: "Khalid Motors",
    subtitle: "Luxury, trusted and ready inventory.",
    image: "/images/largead.png",
    href: "/search?dealer=khalid-motors",
    cta: "View showroom",
  },
  {
    title: "Royal Drive Motors",
    subtitle: "Certified SUVs and premium family cars.",
    image: "/images/car5.png",
    href: "/search?dealer=royal-drive-motors",
    cta: "Browse deals",
  },
  {
    title: "Prime Autoz",
    subtitle: "Sedans, Roadsters & every journey.",
    image: "/images/drivedream.png",
    href: "/search?dealer=prime-autoz",
    cta: "Browse stock",
  },
  {
    title: "Alpha Equipment",
    subtitle: "Heavy machinery for active GCC projects.",
    image: "/images/img4.png",
    href: buildCategorySearchHref(CATEGORY_KEYS.HEAVY),
    cta: "Explore equipment",
  },
];

const marketplaceBenefits = [
  {
    title: "Verified Sellers",
    text: "Every dealer passes identity, trade license, and compliance review.",
    icon: BadgeCheck,
  },
  {
    title: "Secure Marketplace",
    text: "End-to-end encrypted messaging. Your contact details stay private.",
    icon: Shield,
  },
  {
    title: "Commercial Marketplace",
    text: "The only platform purpose-built for commercial and enterprise fleet buyers.",
    icon: Building2,
  },
  {
    title: "Heavy Equipment",
    text: "Specialized categories for construction, agriculture, and industrial machinery.",
    icon: Settings,
  },
  {
    title: "Multiple Countries",
    text: "One platform, six GCC countries . Easily Switch through Countries",
    icon: Globe,
  },
  {
    title: "Trusted Dealers",
    text: "Rated and reviewed by thousands of verified buyers every month.",
    icon: Medal,
  },
  {
    title: "Fast Search",
    text: "Sub-second search across multiple listings with advanced filters.",
    icon: Zap,
  },
  {
    title: "Easy Contact",
    text: "One-click inquiries sent directly to verified sellers and dealers.",
    icon: MessageCircle,
  },
];

// FAQs are managed in the admin panel (FAQ Management > Homepage FAQs).
const getHomeFaqs = async () => {
  try {
    const base = String(API_BASE_URL).replace(/\/+$/, "");
    const url = new URL(`${base}/faqs?section=home`, SITE_URL);

    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`FAQ request failed with status ${response.status}`);
    }

    const body = await response.json();
    const data = body?.data ?? body;

    return Array.isArray(data) ? data : data?.items ?? [];
  } catch (error) {
    console.error("[HomePage:getHomeFaqs]", error);
    return [];
  }
};

const getCreative = (ad) =>
  ad?.creatives?.desktop ||
  ad?.creatives?.tablet ||
  ad?.creatives?.mobile ||
  null;

const getResponsiveAdSources = (ad) => {
  const creatives = ad?.creatives || {};
  const fallback = getCreative(ad);

  return {
    desktop: creatives.desktop?.url || fallback?.url || "",
    tablet:
      creatives.tablet?.url || creatives.desktop?.url || fallback?.url || "",
    mobile:
      creatives.mobile?.url || creatives.tablet?.url || fallback?.url || "",
  };
};

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );

const withFallbackRedirect = (ad, fallback) =>
  ad ? { ...ad, redirectTo: ad.redirectTo || fallback?.href || "#" } : null;

const formatViews = (value) => {
  const views = Number(value);
  return Number.isFinite(views) ? views.toLocaleString("en-US") : "";
};

const mapPublicListingToCard = (listing, options = {}) => ({
  image: listing?.image || "/images/car1-home-597.webp",
  imageVariants: listing?.imageVariants || [],
  isFeatured: options.isFeatured ?? Boolean(listing?.isFeatured),
  isBumpedToTop: options.isBumpedToTop ?? Boolean(listing?.isBumpedToTop),
  title: getListingCardTitle(listing),
  subtitle: listing?.type || listing?.category?.name || "Vehicle",
  price: formatServicePrice(listing?.price, {
    currency: options.currency,
    listingType: listing?.listingType,
    rentalPrices: listing?.rentalPrices,
  }),
  priceDetails: {
    value: listing?.price,
    currency: options.currency,
    listingType: listing?.listingType,
    rentalPrices: listing?.rentalPrices,
    isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
  },
  isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
  meta: getListingCardMeta(listing),
  highlights: [
    (options.isBumpedToTop ?? Boolean(listing?.isBumpedToTop))
      ? "Bump to top"
      : "Featured placement",
    listing?.sellerType === "dealer" || listing?.sellerType === "admin"
      ? "Dealer verified"
      : "",
  ].filter(Boolean),
  location: listing?.location,
  seller: listing?.dealer,
  sellerHref: listing?.sellerPath || listing?.sellerCanonicalPath || "",
  sellerId: listing?.sellerId,
  sellerType: listing?.sellerType,
  sellerVerified:
    listing?.sellerType === "dealer" || listing?.sellerType === "admin",
  views: formatViews(listing?.views),
  publishedAt: listing?.publishedAt,
  listingId: listing?.id,
  isSaved: listing?.isSaved,
  href: listing?.canonicalPath || `/listing/${listing?.id}`,
});

const mapFeaturedListingToCard = (listing, options = {}) =>
  mapPublicListingToCard(listing, {
    ...options,
    isFeatured: true,
  });

const getUnavailableMessage = (selectedCity) =>
  selectedCity
    ? `Listings are not available in ${selectedCity} right now.`
    : "Select a city to view available listings.";

const EmptyListingState = ({
  selectedCity,
  message,
  actionHref = "/search",
  st = (text) => text,
}) => (
  <div className="col-span-full flex min-h-[260px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-sm">
    <div className="mx-auto max-w-md">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        <SearchCheck size={24} />
      </span>
      <h3 className="mt-4 text-lg font-black text-slate-950">
        {message || st(getUnavailableMessage(selectedCity))}
      </h3>
      <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
        {st(
          "Please check another city or come back shortly as new listings are published.",
        )}
      </p>
      <Link
        href={actionHref}
        className="mt-5 inline-flex h-10 items-center justify-center rounded bg-blue-600 px-5 text-sm font-black text-white transition hover:bg-blue-700"
      >
        {st("Explore other listings")}
      </Link>
    </div>
  </div>
);

const EmptyDealerState = ({ st = (text) => text }) => (
  <div className="col-span-full flex min-h-[240px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-sm">
    <div className="mx-auto max-w-md">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        <Building2 size={24} />
      </span>
      <h3 className="mt-4 text-lg font-black text-slate-950">
        {st("No dealers are available right now.")}
      </h3>
      <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
        {st(
          "Verified dealers from across the Gulf will appear here as soon as they are published.",
        )}
      </p>
    </div>
  </div>
);

const MobileCardScrollCue = ({ st = (text) => text }) => (
  <>
    <span className="pointer-events-none absolute bottom-9 end-0 top-0 z-10 w-12 bg-gradient-to-l rtl:bg-gradient-to-r from-[#f6f8fb] via-[#f6f8fb]/80 to-transparent sm:hidden" />
    <div className="relative z-20 mt-2 flex items-center justify-end sm:hidden">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dbe4f0] bg-white px-3 py-1 text-[11px] font-black text-[#2454ef] shadow-sm">
        {st("Swipe")}
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </div>
  </>
);

const withLanguage = (params = {}, language = "en") =>
  language === "ar" ? { ...params, lang: "ar" } : params;

const getHomeAdvertisements = async ({
  countryIso = "",
  language = "en",
} = {}) => {
  try {
    const payload = await getPublicServerData("/advertisements", {
      params: withLanguage(
        {
          category: "HOME_PAGE_BANNER",
          countryIso,
          limit: 6,
          random: true,
        },
        language,
      ),
      ...HOME_NO_STORE_FETCH,
    });
    return payload?.items || [];
  } catch {
    return [];
  }
};

const getHomeStats = async (countryIso) => {
  if (!countryIso) return null;

  try {
    const stats = await getPublicServerData("/home-stats", {
      params: { countryIso },
      revalidate: 60,
      tags: ["home-stats"],
    });
    return stats?.countryIso === countryIso ? stats : null;
  } catch {
    return null;
  }
};

const getPublicListings = async (
  params = {},
  language = "en",
  options = {},
) => {
  try {
    const payload = await getPublicServerData("/vehicle-listings/search", {
      params: cleanParams(withLanguage(params, language)),
      cache: options.cache ?? HOME_NO_STORE_FETCH.cache,
      revalidate: options.revalidate ?? 60,
      tags: options.tags ?? ["public-listings", "home"],
    });
    return payload?.items || [];
  } catch {
    return [];
  }
};

const getFeaturedListings = async (params = {}, language = "en") =>
  getPublicListings(
    {
      ...params,
      featured: "true",
      limit: "8",
    },
    language,
    {
      cache: "no-store",
    },
  );

const getMostViewedListings = async (params = {}, language = "en") =>
  getPublicListings(
    {
      ...params,
      limit: String(HOME_SECTION_CARD_LIMIT),
      sort: "views",
    },
    language,
  );

const getBrandOptions = async (language = "en") => {
  try {
    const payload = await getPublicServerData("/catalog/brands/options", {
      params: withLanguage(
        {
          status: "ACTIVE",
        },
        language,
      ),
      ...HOME_NO_STORE_FETCH,
    });
    return payload || [];
  } catch {
    return [];
  }
};

const getDealers = async (params, language) => {
  try {
    const payload = await getPublicServerData(
      "/vehicle-listings/featured-dealers",
      {
        params: cleanParams(withLanguage(params, language)),
        ...HOME_NO_STORE_FETCH,
      },
    );
    return payload?.items || [];
  } catch {
    return [];
  }
};

const getHomeDealerCards = async (params, language) => {
  const featuredDealers = await getDealers(
    { ...params, limit: HOME_SECTION_RANDOM_POOL_LIMIT, featuredOnly: true },
    language,
  );
  const featuredCards = shuffleItems(featuredDealers).slice(0, HOME_SECTION_CARD_LIMIT);
  const remainingSlots = HOME_SECTION_CARD_LIMIT - featuredCards.length;
  if (remainingSlots === 0) return featuredCards;

  const dealers = await getDealers(
    { ...params, limit: HOME_SECTION_CARD_LIMIT },
    language,
  );
  const featuredIds = new Set(featuredCards.map((dealer) => dealer.id));
  const fallbackCards = dealers
    .filter((dealer) => !featuredIds.has(dealer.id))
    .slice(0, remainingSlots);

  return [...featuredCards, ...fallbackCards];
};

const getCategoryTypeCounts = async (params = {}, language = "en") => {
  try {
    const payload = await getPublicServerData(
      "/vehicle-listings/category-type-counts",
      {
        params: cleanParams(withLanguage(params, language)),
        ...HOME_NO_STORE_FETCH,
      },
    );
    return payload?.counts || {};
  } catch {
    return {};
  }
};

const PromoBannerSlot = ({ ad, ads = [], eager = false, rotateMs = HOME_AD_ROTATE_MS }) => {
  const dynamicAds = (ads.length ? ads : ad ? [ad] : [])
    .filter((item) => getCreative(item)?.url)
    .map((item) => ({
      ...item,
      redirectTo: item?.redirectTo || "/profile/advertisements?create=1",
    }));

  if (dynamicAds.length) {
    return <HomeAdBanner ads={dynamicAds} eager={eager} rotateMs={rotateMs} />;
  }

  return <HomeAdBanner eager={eager} rotateMs={rotateMs} />;
};

const BrandStrip = ({ brands, st = (text) => text }) => {
  const visibleBrands = brands
    .map((brand) => {
      const name = brand?.name || brand?.label || st("Brand");
      const brandId = brand?._id || brand?.id || "";
      const categoryId =
        typeof brand?.category === "string"
          ? brand.category
          : brand?.category?._id || "";
      const params = new URLSearchParams();

      if (brandId) params.set("brand", brandId);
      if (categoryId) params.set("categoryId", categoryId);

      return {
        id: brandId || name,
        name,
        logoUrl: brand?.brandLogo?.url || brand?.logoUrl || "",
        href: `/search?${params.toString()}`,
      };
    })
    .slice(0, 10);

  if (!visibleBrands.length) return null;

  return (
    <section className="site-container mt-10">
      <SectionHeader
        eyebrow={st("Explore")}
        title={st("Browse by brand")}
        description={st(
          "Search by your preferred manufacturer across all listing types.",
        )}
        actionHref="/search"
        actionLabel={st("All brands")}
        className="mb-6"
      />

      {/*
        Mobile (< 640px): compact cards (~26% shorter), smaller logo and gaps.
        Tablet (640px - 1023px): original card size - unchanged.
        Desktop (>= 1024px): slightly taller card so two-line names (e.g. "Alfa Romeo") are never cut off.
        Every card in a given layout shares the same height; the name area reserves two lines.
      */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-10">
        {visibleBrands.map((brand) => (
          <Link
            key={brand.id}
            href={brand.href}
            className="flex h-[68px] flex-col items-center justify-center rounded-xl border border-[#e6edf5] bg-white px-2 py-1.5 text-center transition hover:border-[#2554e8]/30 hover:shadow-sm sm:h-[92px] sm:px-3 sm:py-4 lg:h-[108px] lg:py-3"
          >
            <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f8fafc] text-[9px] font-black text-slate-500 sm:h-10 sm:w-10 sm:text-xs">
              {brand.logoUrl ? (
                <Image
                  src={brand.logoUrl}
                  alt=""
                  width={40}
                  height={40}
                  className="h-full w-full object-contain"
                />
              ) : (
                brand.name.slice(0, 2).toUpperCase()
              )}
            </span>
            <span className="mt-1 flex h-6 w-full items-center justify-center overflow-hidden text-[10px] font-semibold leading-3 text-[#293548] sm:mt-3 sm:h-auto sm:max-h-7 sm:text-xs sm:leading-[14px] lg:mt-2 lg:h-7 lg:max-h-none">
              <span className="line-clamp-2 w-full break-words">
                {st(brand.name)}
              </span>
            </span>
          </Link>
        ))}
      </div>

      {/* The header's "All brands" action is not visible on mobile, so it is repeated here for < 640px only. */}
      <div className="mt-3 flex justify-center sm:hidden">
        <Link
          href="/search"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#2454ef]"
        >
          {st("All brands")}
          <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
};

const MarketplaceBenefits = ({ currency, st = (text) => text }) => (
  <section className="mt-12 border-y border-[#e7edf5] bg-[#f6f9fc] pb-6 pt-9 sm:pb-[29px] sm:pt-[57px]">
    <div className="mx-auto w-[min(calc(100%_-_32px),1200px)]">
      <SectionHeader
        eyebrow={st("WHY CHOOSE US")}
        title={st("Built for the GCC marketplace")}
        description={st(
          "GulfInCart is purpose-built for the Gulf's unique vehicle and equipment market.",
        )}
        align="center"
        className="mb-0"
      />

      {/* Cards size to their content (equal height per row) instead of a fixed height, so text never overflows. */}
      <div className="mt-6 grid gap-2.5 sm:mt-[46px] sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {marketplaceBenefits.map(({ title, text, icon: Icon }) => (
          <div
            key={title}
            className="flex h-full items-start gap-3 rounded-2xl border border-[#e7edf5] bg-white px-4 py-3.5 sm:min-h-[126px] sm:gap-4 sm:px-5 sm:py-[22px]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] bg-[#ecf4ff] text-[#2454ef]">
              <Icon size={18} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[13px] font-black leading-[18px] text-[#111722] sm:text-[14px]">
                {st(title)}
              </h3>
              <p className="mt-1 text-[12px] font-medium leading-[18px] text-[#64748b] sm:mt-2 sm:text-[13px] sm:leading-[19px]">
                {st(text)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const SellForFreeBanner = ({ currency, st = (text) => text }) => (
  <section className="mx-auto mt-12 w-[min(calc(100%_-_32px),1262px)]">
    <div className="relative overflow-hidden bg-[#f3f6ff] px-4 pb-6 pt-10 sm:px-12 sm:py-9 lg:h-[500px] lg:px-[96px] lg:py-[72px]">
      {/* Ribbon: smaller on mobile so it never overlaps the heading */}
      <span className="pointer-events-none absolute right-0 top-0 z-20 h-[84px] w-[88px] overflow-hidden sm:h-[140px] sm:w-[144px]">
        <span className="absolute right-[-34px] top-[16px] block w-[136px] rotate-45 bg-[#d40000] py-1 text-center text-[11px] font-bold leading-none text-white sm:right-[-52px] sm:top-[28px] sm:w-[226px] sm:py-2 sm:text-[18px]">
          {st("Free Listings")}
        </span>
      </span>

      <div className="grid items-center gap-5 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_298px]">
        <div>
          <h2 className="max-w-[520px] text-[27px] font-bold leading-[1.18] tracking-normal min-[400px]:text-[32px] sm:text-[48px]">
            <span className="text-[#050915]">{st("Start")} </span>
            <span className="bg-gradient-to-r from-[#07133c] to-[#2454ef] bg-clip-text text-transparent">
              {st("Selling for")}
            </span>
            <br />
            <span className="bg-gradient-to-r from-[#050915] via-[#071540] to-[#2454ef] bg-clip-text text-transparent">
              {st("Free today")}
            </span>
          </h2>
          <p className="mt-4 max-w-[750px] text-[14px] font-medium leading-[1.45] tracking-normal text-[#050505] min-[400px]:text-[16px] sm:mt-8 sm:text-[25px] sm:leading-[1.38]">
            {st(
              "Enjoy a free vehicle listing as an individual seller or receive 2 months free on every Business Showcase plan for your dealership.",
            )}
          </p>
          <Link
            href="/profile/my-listings"
            className="mt-5 inline-flex h-10 w-full max-w-[170px] items-center justify-center rounded-lg bg-[#2454ef] px-5 text-[15px] font-semibold text-white transition hover:bg-[#173fc0] sm:mt-9 sm:h-[52px] sm:max-w-[235px] sm:px-8 sm:text-[22px]"
          >
            {st("Try for Free")}
          </Link>
        </div>

        <article className="relative z-10 mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl bg-white shadow-[0_4px_7px_rgba(15,23,42,0.32)] sm:max-w-[298px]">
          <div className="relative aspect-[298/205] w-full overflow-hidden bg-slate-100">
            <Image
              src="/images/img2.png"
              alt="Featured motorcycle listing"
              fill
              sizes="298px"
              className="object-cover"
            />
            <span className="absolute left-3 top-2.5 inline-flex h-5 items-center gap-1 rounded-[10px] bg-[#a95500] px-2.5 text-[11px] font-semibold text-white sm:left-[27px] sm:top-3">
              <Star size={11} fill="currentColor" />
              {st("Featured")}
            </span>
            <span className="absolute bottom-2 right-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold text-white">
              <Eye size={12} />
              1,205
            </span>
          </div>

          <div className="px-3.5 pb-2 pt-3 sm:px-4">
            <div className="flex items-start justify-between gap-2">
              <p className="whitespace-nowrap text-[15px] font-bold leading-tight text-[#252525] sm:text-[18px]">
                {formatServicePrice(285000, { currency })}
              </p>
              <p className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#596171] sm:text-[11px]">
                <Clock3 size={12} />
                {st("2 Days ago")}
              </p>
            </div>

            <Link
              href="/profile/my-listings"
              className="mt-1 block text-[14px] font-medium leading-tight text-[#2454ef] sm:text-[15px]"
            >
              2023 BMW 530i M Sport
            </Link>

            <div className="mt-1 flex flex-wrap gap-1">
              {["2023", "Petrol", "6533 km", "Gear"].map((item) => (
                <span
                  key={item}
                  className="inline-flex h-[23px] items-center rounded-lg bg-[#f3f3f3] px-2.5 text-[11px] font-medium text-[#596171]"
                >
                  {st(item)}
                </span>
              ))}
            </div>

            <p className="mt-2 text-[12px] font-normal text-[#596171]">
              {st("Riyadh")} , {st("UAE")}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-[#2d2d2d]">
              {st("Desert Agri Equipment")}
              <BadgeCheck
                size={12}
                className="text-[#2fc966]"
                fill="currentColor"
                strokeWidth={3}
              />
            </p>

            <Link
              href="/profile/my-listings"
              className="mt-3 flex h-[34px] items-center justify-center rounded-[13px] bg-gradient-to-r from-[#2454ef] to-[#132c82] text-[12px] font-semibold text-white"
            >
              {st("List for Free")}
            </Link>
          </div>
        </article>
      </div>
    </div>
  </section>
);

const FaqSection = async ({ st = (text) => text }) => {
  const faqItems = await getHomeFaqs();

  // No published FAQs: hide the whole section instead of an empty heading.
  if (faqItems.length === 0) return null;

  return (
    <section className="mt-10 bg-white px-4 py-8 sm:mt-12 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-[960px]">
        <SectionHeader
          eyebrow={st("FAQ")}
          title={st("Frequently Asked Questions")}
          description={st(
            "Find answers to common questions about buying, selling, renting and listing vehicles on GulfInCart.",
          )}
          align="center"
          className="mb-0"
        />

        <div className="mt-6 space-y-2.5 sm:mt-8 sm:space-y-3">
          {faqItems.map((item, index) => (
            <details
              key={item.id || item.question}
              className="group rounded-[14px] border border-[#e6ebf2] bg-white px-5 shadow-[0_1px_1px_rgba(15,23,42,0.02)] sm:px-6"
              open={index === 0}
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[13px] font-black font-medium text-[#111827] marker:hidden">
                <span>{item.question}</span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f2f4f8] text-[#8c96a6] transition group-open:bg-[#2454ef] group-open:text-white">
                  <ChevronDown
                    size={15}
                    className="transition group-open:rotate-180"
                  />
                </span>
              </summary>
              <p className="pb-4 pr-8 text-[13px] font-medium leading-6 text-[#596171] sm:pr-10">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

export default function HomePage() {
  const apiOrigin = new URL(API_BASE_URL, SITE_URL).origin;
  const shouldPreconnect = apiOrigin !== new URL(SITE_URL).origin;

  return (
    <>
      {shouldPreconnect && (
        <link
          rel="preconnect"
          href={apiOrigin}
          crossOrigin={API_WITH_CREDENTIALS ? "use-credentials" : "anonymous"}
        />
      )}
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  const [country, language] = await Promise.all([
    getServerCountry(),
    getServerLanguage(),
  ]);
  const st = createStaticTranslator(language);

  return (
    <div className="bg-[#f6f8fb] pb-16">
      {/*
        HERO - stays a horizontal, landscape banner on every screen size.
        Height, padding, heading, subtitle and quick-search chips scale down
        with the viewport (clamp) instead of stacking vertically, so the
        background image is no longer heavily cropped.
      */}
      <section className="site-container pt-0">
        <div className="relative flex aspect-[16/9] items-stretch justify-center rounded-lg px-2.5 pb-3 pt-4 text-center text-white min-[480px]:px-4 min-[480px]:pb-4 min-[480px]:pt-7 md:aspect-auto md:min-h-[330px] md:items-center md:px-8 md:py-10 lg:min-h-[420px] lg:py-16">
          {/* clipping sirf background par */}
          <div className="absolute inset-0 overflow-hidden rounded-lg">
            <HomeHeroSlider />
          </div>

          {/* mobile: column, heading top / form bottom. desktop: pehle jaisa block */}
          <div className="relative z-10 flex w-full max-w-[1220px] flex-col justify-between md:block">
            <div>
              <h1 className="mx-auto text-center font-semibold leading-[1.15] tracking-normal text-white text-[clamp(20px,6vw,44px)]">
                {country ? (
                  <>
                    <span className="block md:inline">
                      {st("Find Vehicles & Equipment")}
                    </span>
                    <span className="hidden md:inline"> — </span>
                    <span className="block md:inline text-white/95 text-[0.85em] md:text-[1em] font-medium md:font-semibold">
                      {st(country.name)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block md:inline">
                      {st("Find Vehicles & Equipment")}
                    </span>
                    <span className="block md:inline md:before:content-['\00a0']">
                      {st("in GCC")}
                    </span>
                  </>
                )}
              </h1>

              <p className="mx-auto mt-1.5 text-[clamp(8.5px,2.3vw,18px)] leading-snug tracking-normal text-white/90 md:mt-4">
                {st("Cars")} &bull; {st("Motorcycles")} &bull;{" "}
                {st("Commercial Vehicles")} &bull; {st("Heavy Equipment")}{" "}
                &bull; {st("Buggies")} &bull; {st("Caravans")}
              </p>
            </div>

            <HomeSearchForm />

            {/* DESKTOP quick search (hero ke andar, unchanged) */}
            <div
              className={`${inter.className} mt-6 hidden flex-nowrap items-center justify-center gap-2.5 md:flex`}
            >
              <span className="shrink-0 text-[16px] font-semibold text-white">
                {st("Quick search:")}
              </span>

              <div className="flex flex-wrap justify-center gap-2.5">
                {quickSearches.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="inline-flex h-9 min-w-0 max-w-full items-center justify-center overflow-hidden rounded-[14px] bg-white/20 px-4 text-[16px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-white/30"
                  >
                    <span className="block min-w-0 truncate whitespace-nowrap text-[16px]">
                      <LocalizedText>{item.label}</LocalizedText>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MOBILE / TAB quick search: hero ke niche, single line, horizontal scroll */}
      <section className={`${inter.className} site-container pt-2 md:hidden`}>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-[12px] font-semibold text-slate-700 min-[480px]:text-[13px]">
            {st("Quick search:")}
          </span>

          <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {quickSearches.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-slate-100 px-3 !text-[11px] font-semibold text-slate-800 ring-1 ring-slate-200 active:bg-slate-200 min-[480px]:h-8 min-[480px]:text-[12px]"
              >
                <LocalizedText>{item.label}</LocalizedText>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/*
        CATEGORIES - every card keeps the same 1.3 : 1 ratio as desktop, so the
        full image is shown (no square crop on mobile). Two per row on mobile,
        four per row from 640px up, with smaller cards, text and gaps.
      */}
      <section className="site-container mt-8">
        <SectionHeader
          eyebrow={st("Explore")}
          title={st("Categories")}
          description={st(
            "Discover vehicles and equipment from sellers across the GCC. New listings added regularly.",
          )}
        />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:gap-7">
          {categories.map((category) => (
            <Link
              key={category.title}
              href={category.href}
              className="group relative isolate aspect-[1.3/1] overflow-hidden rounded-xl bg-black text-white"
            >
              <Image
                src={category.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 25vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />

              {/* Overall darkness */}
              {/* <span className="absolute inset-0 bg-black/35" /> */}

              {/* Exact Figma gradient */}
              <span
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, #000000 -0.24%, rgba(0, 0, 0, 0) 100.09%)",
                }}
              />

              <span className="absolute left-2.5 top-2.5 z-10 max-w-[90%] text-white text-[12px] font-semibold leading-[1.1] sm:left-3 sm:top-3.5 sm:text-[14px] md:text-[17px] lg:left-5 lg:top-6 lg:text-[24px] [text-shadow:3px_4px_14px_rgba(0,0,0,1),0_0_34px_rgba(0,0,0,1)]">
                {st(category.title)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Suspense key={[country?.code || "global", language].join(":")} fallback={<HomeDataSkeleton />}>
        <HomeData country={country} language={language} st={st} />
      </Suspense>
    </div>
  );
}

async function HomeData({ country, language, st }) {
  const selectedCountry = country?.name || "";
  const selectedCountryIso = country?.code.toUpperCase() || "";
  const selectedCurrency = getServiceCountryCurrencyByName(selectedCountry);
  const selectedCity = selectedCountry;
  const countryParams = selectedCountry ? { country: selectedCountry } : {};
  const [
    homeAds,
    featuredListings,
    homeDealerCards,
    mostViewedListings,
    brands,
    categoryTypeCounts,
    homeStats,
    seo,
  ] = await Promise.all([
    getHomeAdvertisements({ countryIso: selectedCountryIso, language }),
    selectedCountry
      ? getFeaturedListings(countryParams, language)
      : Promise.resolve([]),
    getHomeDealerCards(countryParams, language),
    getMostViewedListings(countryParams, language),
    getBrandOptions(language),
    getCategoryTypeCounts(countryParams, language),
    getHomeStats(selectedCountryIso),
    getPublicSeoSettingServer("homepage"),
  ]);
  const featuredCardLimit = 8;
  const featuredListingCards = featuredListings
    .map((listing) =>
      mapFeaturedListingToCard(listing, { currency: selectedCurrency }),
    )
    .slice(0, featuredCardLimit);
  const hasFeaturedListings = featuredListingCards.length > 0;
  const firstFeaturedRow = featuredListingCards.slice(0, 4);
  const secondFeaturedRow = featuredListingCards.slice(4, featuredCardLimit);
  const bodyTypeAdBanners = homeAds
    .slice(2, 4)
    .map((ad, index) => withFallbackRedirect(ad, fallbackHomeAds[2 + index]))
    .filter((ad) => getCreative(ad)?.url);
  const reviewAdBanners = homeAds
    .slice(4, 6)
    .map((ad) => withFallbackRedirect(ad, fallbackHomeAds[3]))
    .filter((ad) => getCreative(ad)?.url);
  const mostViewedCards = mostViewedListings
    .map((listing) =>
      mapPublicListingToCard(listing, { currency: selectedCurrency }),
    )
    .slice(0, HOME_SECTION_CARD_LIMIT);
  const jsonLd = websiteSchema(SITE_URL, country?.code || "bh", language, seo?.metaDescription || st(FALLBACK_DESCRIPTION));

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeSchema(jsonLd) }}
        />
      )}

      <section className="site-container mt-8">
        <PromoBannerSlot
          ad={homeAds[0]}
          eager
          fallback={fallbackHomeAds[0]}
          st={st}
        />
      </section>

      <section className="site-container mt-10">
        <SectionHeader
          eyebrow={st("Top picks")}
          title={st("Featured listings")}
          description={st(
            "Discover premium vehicles and equipment from featured dealers and trusted sellers.",
          )}
        />

        <div className={HOME_CARD_SCROLLER_WRAP_CLASS}>
          <div className={HOME_CARD_SCROLLER_CLASS}>
            {!hasFeaturedListings ? (
              <EmptyListingState selectedCity={selectedCity} st={st} />
            ) : null}
            {hasFeaturedListings
              ? firstFeaturedRow.map((vehicle) => (
                  <MarketplaceCard
                    key={`${vehicle.title}-${vehicle.href}`}
                    className={HOME_SCROLL_CARD_CLASS}
                    {...vehicle}
                  />
                ))
              : null}
            {hasFeaturedListings
              ? secondFeaturedRow.map((vehicle) => (
                  <MarketplaceCard
                    key={`${vehicle.title}-${vehicle.href}`}
                    className={HOME_SCROLL_CARD_CLASS}
                    {...vehicle}
                  />
                ))
              : null}
          </div>
          {featuredListingCards.length > 1 ? (
            <MobileCardScrollCue st={st} />
          ) : null}
        </div>
      </section>

      <section className="site-container mt-10">
        <BecomeDealerBanner />
      </section>

      <section className="site-container mt-10">
        <SectionHeader
          eyebrow={st("TOP PICKS")}
          title={st("Most Viewed Vehicles")}
          description={st(
            "Top viewed marketplace listings from across the Gulf countries.",
          )}
          actionHref="/search?sort=views"
          actionLabel={st("View vehicles")}
        />

        <div className={HOME_CARD_SCROLLER_WRAP_CLASS}>
          <div className={HOME_CARD_SCROLLER_CLASS}>
            {mostViewedCards.length ? (
              mostViewedCards.map((listing) => (
                <MarketplaceCard
                  key={`${listing?.title}-${listing?.href}`}
                  className={HOME_SCROLL_CARD_CLASS}
                  {...listing}
                />
              ))
            ) : (
              <EmptyListingState
                selectedCity={selectedCity}
                message={
                  selectedCity
                    ? st(
                        `Most viewed vehicle listings are not available right now.`,
                      )
                    : undefined
                }
                actionHref="/search?sort=views"
                st={st}
              />
            )}
          </div>
          {mostViewedCards.length > 1 ? <MobileCardScrollCue st={st} /> : null}
        </div>
      </section>

      <section className="site-container mt-10">
        <SectionHeader
          eyebrow={st("TOP PICKS")}
          title={st("Featured dealers")}
          description={st(
            "Handpicked dealers from across the Gulf. Trusted by buyers and sellers alike.",
          )}
        />

        <div className={HOME_CARD_SCROLLER_WRAP_CLASS}>
          <div className={HOME_CARD_SCROLLER_CLASS}>
            {homeDealerCards.length ? (
              homeDealerCards.map((dealer) => (
                <DealerCard
                  key={dealer.id}
                  dealer={dealer}
                  className={HOME_SCROLL_CARD_CLASS}
                />
              ))
            ) : (
              <EmptyDealerState st={st} />
            )}
          </div>
          {homeDealerCards.length > 1 ? (
            <MobileCardScrollCue st={st} />
          ) : null}
        </div>
      </section>

      <RecentlyViewedSection />

      <section className="site-container mt-10">
        <PromoBannerSlot
          ads={homeAds.slice(1, 4)}
          fallback={fallbackHomeAds[1]}
          st={st}
          rotateMs={HOME_AD_ROTATE_MS}
        />
      </section>

      <BrandStrip brands={brands} st={st} />

      <CategoryTypeExplorer typeCounts={categoryTypeCounts} />

      <section className="site-container mt-10">
        <HomeAdBanner
          ads={bodyTypeAdBanners}
          fallback={fallbackHomeAds[2]}
          aspectClass="aspect-[68/25] sm:aspect-[1024/213] lg:aspect-[24/5]"
          rotateMs={HOME_AD_ROTATE_MS}
        />
      </section>

      <MarketplaceBenefits currency={selectedCurrency} st={st} />

      <SellForFreeBanner currency={selectedCurrency} st={st} />

      <SuccessStoriesSection showContactBlock={false} />

      <section className="site-container mt-8">
        <HomeAdBanner
          ads={reviewAdBanners}
          fallback={fallbackHomeAds[3]}
          aspectClass="aspect-[68/25] sm:aspect-[1024/213] lg:aspect-[24/5]"
          rotateMs={HOME_AD_ROTATE_MS}
        />
      </section>

      {homeStats && (
        <HomeStatsSection
          key={selectedCountryIso}
          stats={homeStats}
          labels={{
            activeListings: st("Active Listings"),
            registeredUsers: st("Registered users"),
            dealersAndShowrooms: st("Dealer & Showrooms"),
            vehiclesSold: st("Vehicles marked as sold"),
            countryVisitors: `${st("Visitors in")} ${countryName(selectedCountryIso, language)}`,
            gccCountries: st("GCC Countries"),
          }}
          variant="strip"
        />
      )}

      {/* Latest 4 published blogs */}
      <LatestBlogsSection language={language} />

      {/* FAQ */}
      <Suspense fallback={null}>
        <FaqSection st={st} />
      </Suspense>
    </>
  );
}