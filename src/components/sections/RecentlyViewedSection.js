"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import MarketplaceCard from "@/components/cards/MarketplaceCard";
import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLocation } from "@/context/LocationContext";
import { getRecentViewedListingsApi } from "@/modules/vehicleListing/api/vehicleListingApi";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import { getAccessToken } from "@/utils/tokenStorage";
import SectionHeader from "@/components/sections/SectionHeader";

const RECENTLY_VIEWED_CARD_LIMIT = 8;
const RECENTLY_VIEWED_RANDOM_POOL_LIMIT = 12;
const RECENTLY_VIEWED_SCROLLER_WRAP_CLASS =
  "relative -me-[var(--site-gutter)] pe-[var(--site-gutter)] sm:me-0 sm:pe-0";
const RECENTLY_VIEWED_SCROLLER_CLASS =
  "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 pe-2 scrollbar-none sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 sm:pe-0 md:grid-cols-3 lg:grid-cols-4";
const RECENTLY_VIEWED_CARD_CLASS =
  "h-full shrink-0 basis-[calc(100%-40px)] snap-start sm:basis-auto";

const formatViews = (value) => {
  const views = Number(value);
  return Number.isFinite(views) ? views.toLocaleString("en-US") : "";
};

const shuffleItems = (items = []) =>
  [...items]
    .map((item) => ({ item, rank: Math.random() }))
    .sort((first, second) => first.rank - second.rank)
    .map(({ item }) => item);

const mapListingToCard = (listing, currency) => ({
  image: listing?.image || "/images/car1-home-597.webp",
  imageVariants: listing?.imageVariants || [],
  isBumpedToTop: listing?.isBumpedToTop,
  title: getListingCardTitle(listing),
  price: formatServicePrice(listing?.price, {
    currency,
    listingType: listing?.listingType,
    rentalPrices: listing?.rentalPrices,
  }),
  priceDetails: {
    value: listing?.price,
    currency,
    listingType: listing?.listingType,
    rentalPrices: listing?.rentalPrices,
    isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
  },
  isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
  meta: getListingCardMeta(listing),
  location: listing?.location || "Location not shared",
  seller: listing?.dealer || "Verified seller",
  sellerHref: listing?.sellerPath || listing?.sellerCanonicalPath || "",
  sellerId: listing?.sellerId,
  sellerType: listing?.sellerType,
  sellerVerified: listing?.sellerType === "dealer" || listing?.sellerType === "admin",
  views: formatViews(listing?.views),
  publishedAt: listing?.publishedAt,
  listingId: listing?.id,
  href: listing?.canonicalPath || `/listing/${listing?.id}`,
});

const MobileCardScrollCue = () => (
  <>
    <span className="pointer-events-none absolute bottom-9 end-0 top-0 z-10 w-12 bg-gradient-to-l rtl:bg-gradient-to-r from-[#f6f8fb] via-[#f6f8fb]/80 to-transparent sm:hidden" />
    <div className="relative z-20 mt-2 flex items-center justify-end sm:hidden">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dbe4f0] bg-white px-3 py-1 text-[11px] font-black text-[#2454ef] shadow-sm"><LocalizedText>{"Swipe"}</LocalizedText><ArrowRight className="h-3.5 w-3.5" />
      </span>
    </div>
  </>
);

export default function RecentlyViewedSection() {
  const { selectedCountry } = useLocation();
  const country = selectedCountry?.name;
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!country || !getAccessToken()) return;

    let isActive = true;

    getRecentViewedListingsApi({ country, limit: RECENTLY_VIEWED_RANDOM_POOL_LIMIT })
      .then((data) => {
        if (isActive) {
          setResult({
            country,
            items: shuffleItems(data?.items || []).slice(0, RECENTLY_VIEWED_CARD_LIMIT),
          });
        }
      })
      .catch(() => {
        if (isActive) {
          setResult({ country, items: [] });
        }
      });

    return () => {
      isActive = false;
    };
  }, [country]);

  if (result?.country !== country || !result?.items.length) return null;
  const { items } = result;

  return (
    <section className="site-container mt-10">
      <SectionHeader
          eyebrow="TOP PICKS"
          title="Recently Viewed"
        />

      <div className={RECENTLY_VIEWED_SCROLLER_WRAP_CLASS}>
        <div className={RECENTLY_VIEWED_SCROLLER_CLASS}>
          {items.map((listing) => (
            <MarketplaceCard
              key={listing?.id}
              className={RECENTLY_VIEWED_CARD_CLASS}
              {...mapListingToCard(listing, selectedCurrency)}
            />
          ))}
        </div>
        {items.length > 1 ? <MobileCardScrollCue /> : null}
      </div>
    </section>
  );
}
