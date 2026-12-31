"use client";

import { Phone } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import apiClient from "@/services/apiClient";
import { trackAdvertisementClickApi } from "@/modules/advertisement/api/advertisementApi";
import {
  ADVERTISEMENT_FALLBACK_GROUPS,
  getAdvertisementFallbackAds,
  getAdsWithFallbacks,
  isFallbackAdvertisement,
} from "@/modules/advertisement/advertisementFallbacks";
import DealerPlanAdBadge from "./DealerPlanAdBadge";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/context/LanguageContext";
import LocalizedText from "@/components/i18n/LocalizedText";
import ArabicFallbackCreative from "./ArabicFallbackCreative";

export const AD_CATEGORIES = {
  HOME_PAGE_BANNER: "HOME_PAGE_BANNER",
  LISTING_BANNER: "LISTING_BANNER",
  SMALL_ADVERTISEMENT_SPACE: "SMALL_ADVERTISEMENT_SPACE",
};

export const SMALL_AD_GAPS = [4, 5, 7, 6, 9, 8, 11];
export const MOBILE_LISTING_BANNER_EVERY = 6;
export const TABLET_LISTING_BANNER_EVERY = 9;
export const DESKTOP_LISTING_BANNER_EVERY = 12;

const getFallbackAd = (group, index = 0) => {
  const fallbackAds = getAdvertisementFallbackAds(group);
  return fallbackAds[index % fallbackAds.length] || null;
};

const isReservedAdSlot = (slot) =>
  slot % MOBILE_LISTING_BANNER_EVERY === 0 ||
  slot % TABLET_LISTING_BANNER_EVERY === 0 ||
  slot % DESKTOP_LISTING_BANNER_EVERY === 0;

export const getIrregularSmallAdSlots = (resultsCount) => {
  const slots = new Set();
  let nextSlot = 0;
  let gapIndex = 0;

  while (nextSlot < resultsCount) {
    nextSlot += SMALL_AD_GAPS[gapIndex % SMALL_AD_GAPS.length];

    if (nextSlot >= resultsCount) break;

    while (isReservedAdSlot(nextSlot) && nextSlot < resultsCount) {
      nextSlot += 1;
    }

    if (nextSlot < resultsCount) {
      slots.add(nextSlot);
    }

    gapIndex += 1;
  }

  return slots;
};

export const getListingBannerPlacementsForSlot = (slot) => {
  if (!slot) return [];

  const placements = [];

  if (slot % MOBILE_LISTING_BANNER_EVERY === 0) {
    placements.push({
      key: `mobile-${slot}`,
      index: slot / MOBILE_LISTING_BANNER_EVERY - 1,
      className: "md:hidden",
    });
  }

  if (slot % TABLET_LISTING_BANNER_EVERY === 0) {
    placements.push({
      key: `tablet-${slot}`,
      index: slot / TABLET_LISTING_BANNER_EVERY - 1,
      className: "hidden md:block lg:hidden",
    });
  }

  if (slot % DESKTOP_LISTING_BANNER_EVERY === 0) {
    placements.push({
      key: `desktop-${slot}`,
      index: slot / DESKTOP_LISTING_BANNER_EVERY - 1,
      className: "hidden lg:block",
    });
  }

  return placements;
};

export const getAdCreative = (ad) =>
  ad?.creatives?.desktop ||
  ad?.creatives?.tablet ||
  ad?.creatives?.mobile ||
  null;

const getResponsiveAdSources = (ad) => {
  const creatives = ad?.creatives || {};
  const fallback = getAdCreative(ad);

  return {
    desktop: creatives.desktop?.url || fallback?.url || "",
    tablet: creatives.tablet?.url || creatives.desktop?.url || fallback?.url || "",
    mobile: creatives.mobile?.url || creatives.tablet?.url || fallback?.url || "",
  };
};

const ResponsiveAdImage = ({ ad, alt, className = "", fit = "cover", loading, fetchPriority }) => {
  const { language, st } = useLanguage();
  const sources = getResponsiveAdSources(ad);

  if (language === "ar" && isFallbackAdvertisement(ad)) {
    return <ArabicFallbackCreative compact={ad.category === AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE} />;
  }

  if (!sources.desktop) return null;

  return (
    <picture className="absolute inset-0">
      <source media="(max-width: 639px)" srcSet={sources.mobile} />
      <source media="(max-width: 1023px)" srcSet={sources.tablet} />
      <img
        src={sources.desktop}
        alt={st(alt)}
        loading={loading}
        fetchPriority={fetchPriority}
        className={`block ${className} ${fit === "contain" ? "object-contain" : "object-cover"}`}
      />
    </picture>
  );
};

const trackAdView = (adId) => {
  if (!adId || String(adId).startsWith("fallback-")) return;

  apiClient.post(`/advertisements/${adId}/view`).catch(() => {});
};

const useTrackAdView = (ad, enabled = true) => {
  useEffect(() => {
    if (!enabled) return;

    trackAdView(ad?._id);
  }, [ad?._id, enabled]);
};

const normalizePhoneHref = (value = "") =>
  String(value || "").trim().replace(/[^\d+]/g, "");

const getContactActions = (ad) => {
  const details = ad?.details || {};
  const callPhone = details.callPhone || details.phones?.[0] || "";
  const whatsappPhone = details.whatsappPhone || details.phones?.[1] || callPhone;
  const normalizedCall = normalizePhoneHref(callPhone);
  const normalizedWhatsApp = normalizePhoneHref(whatsappPhone).replace(/^\+/, "");

  return {
    callPhone,
    whatsappPhone,
    callHref: normalizedCall ? `tel:${normalizedCall}` : "",
    whatsappHref: normalizedWhatsApp ? `https://wa.me/${normalizedWhatsApp}` : "",
  };
};

export const hasAdContactActions = (ad) => {
  const actions = getContactActions(ad);
  return Boolean(actions.callHref || actions.whatsappHref);
};

export const AdContactButtons = ({
  ad,
  className = "",
  orientation = "row",
}) => {
  const actions = getContactActions(ad);

  if (!actions.callHref && !actions.whatsappHref) return null;

  const trackClick = (action) => {
    trackAdvertisementClickApi(ad?._id, action);
  };

  const layoutClass =
    orientation === "column" ? "flex-col items-end" : "flex-row flex-wrap items-center";

  const btnBase =
    "inline-flex h-7 w-7 items-center justify-center rounded-md border text-[12px] font-semibold tracking-tight shadow-sm transition-all duration-200 hover:-translate-y-px hover:shadow-md active:scale-95 sm:h-8 sm:w-8";

  return (
    <span
      className={`absolute bottom-1.5 right-1.5 z-20 flex ${layoutClass} justify-end gap-1 sm:bottom-2 sm:right-2 sm:gap-1.5 ${className}`}
    >
      {actions.callHref ? (
        <a
          href={actions.callHref}
          onClick={() => trackClick("CALL")}
          className={`${btnBase} border-[#c9d8ff] bg-[#eef3ff] text-[#2454ef] hover:bg-[#e2ebff]`}
          aria-label={`Call ${ad.name || "advertiser"}`}
          title="Call"
        >
          <Phone size={13} strokeWidth={2.4} className="shrink-0 sm:size-[14px]" />
        </a>
      ) : null}

      {actions.whatsappHref ? (
        <a
          href={actions.whatsappHref}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackClick("WHATSAPP")}
          className={`${btnBase} border-[#bfeccf] bg-[#ebfbf1] text-[#0f9d58] hover:bg-[#dcf7e7]`}
          aria-label={`WhatsApp ${ad.name || "advertiser"}`}
          title="WhatsApp"
        >
          <FaWhatsapp size={14} className="shrink-0 sm:size-[15px]" />
        </a>
      ) : null}
    </span>
  );
};

const AdLink = ({
  ad,
  children,
  className = "",
  disableRedirect = false,
  trackView = true,
}) => {
  useTrackAdView(ad, trackView);

  if (!ad) return null;

  if (disableRedirect || hasAdContactActions(ad) || !ad.redirectTo) {
    return (
      <div className={className} aria-label={ad.name || ad.categoryLabel || "Advertisement"}>
        {children}
      </div>
    );
  }

  return (
    <a
      href={ad.redirectTo || "#"}
      className={className}
      aria-label={ad.name || ad.categoryLabel || "Advertisement"}
      target={ad.redirectTo?.startsWith("http") ? "_blank" : undefined}
      rel={ad.redirectTo?.startsWith("http") ? "noreferrer" : undefined}
      onClick={() => {
        if (!isFallbackAdvertisement(ad)) {
          trackAdvertisementClickApi(ad._id, "REDIRECT");
        }
      }}
    >
      {children}
    </a>
  );
};

export const ListingBannerAd = ({ ad, className = "", disableRedirect = false, imageLoading, imagePriority }) => {
  const resolvedAd = ad || getFallbackAd(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);
  const creative = getAdCreative(resolvedAd);
  const aspectClass =
    resolvedAd?.category === AD_CATEGORIES.HOME_PAGE_BANNER
      ? "aspect-[816/300] sm:aspect-[1024/213] lg:aspect-[1440/300]"
      : "aspect-[408/130] sm:aspect-[1024/180] lg:aspect-[1440/250]";

  if (!creative?.url) return null;

  return (
    <AdLink
      ad={resolvedAd}
      className={`relative block overflow-hidden rounded-xl border border-[#e3e9f2] bg-white shadow-sm ${className}`}
      disableRedirect={disableRedirect}
    >
      <span className={`relative block ${aspectClass} bg-[#f5f7fb]`}>
        <DealerPlanAdBadge badge={resolvedAd.dealerPlanBadge} showLabel="desktop" />
        <ResponsiveAdImage
          ad={resolvedAd}
          alt={resolvedAd.name || "Advertisement"}
          className="h-full w-full"
          fit="cover"
          loading={imagePriority ? "eager" : imageLoading}
          fetchPriority={imagePriority ? "high" : undefined}
        />
        <AdContactButtons ad={resolvedAd} />
      </span>
    </AdLink>
  );
};

export const RotatingListingBanner = ({ ads = [], activeIndex = 0, className = "", imagePriority }) => {
  const validAds = getAdsWithFallbacks(
    ads,
    ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER,
    4,
  );

  if (!validAds.length) return null;

  return (
    <ListingBannerAd
      ad={validAds[activeIndex % validAds.length]}
      className={className}
      imagePriority={imagePriority && activeIndex === 0}
    />
  );
};

export const ResponsiveInlineListingBanner = ({ ads = [], index = 0, className = "" }) => {
  const validAds = getAdsWithFallbacks(
    ads,
    ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER,
    4,
  );

  if (!validAds.length) return null;

  return (
    <ListingBannerAd
      ad={validAds[index % validAds.length]}
      className={`col-span-full ${className}`}
    />
  );
};

export const SmallAdCard = ({
  ad,
  className = "",
  disableRedirect = false,
  trackView = true,
}) => {
  const resolvedAd = ad || getFallbackAd(ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE);
  const creative = getAdCreative(resolvedAd);
  const normalizedClassName = className
    .replace(/\bmin-h-(?:full|\[[^\]]+\])\b/g, "")
    .replace(/\baspect-\[[^\]]+\]\b/g, "")
    .trim();

  if (!creative?.url) return null;

  return (
    <AdLink
      ad={resolvedAd}
      className={`relative block h-full w-full overflow-hidden rounded-xl border border-[#e6ebf3] bg-white shadow-sm sm:rounded-2xl ${normalizedClassName}`}
      disableRedirect={disableRedirect}
      trackView={trackView}
    >
      <span className="absolute left-2 top-2 z-10 rounded bg-white/90 px-2 py-1 text-[9px] font-black uppercase tracking-wide text-[#2454ef]">
        Advertisement
      </span>
      <DealerPlanAdBadge badge={resolvedAd.dealerPlanBadge} className="right-2 top-2 h-7 min-w-7" />
      <span className="relative block aspect-[160/227] sm:aspect-[240/340] lg:aspect-[300/425]">
        <ResponsiveAdImage
          ad={resolvedAd}
          alt={resolvedAd.name || "Advertisement"}
          className="h-full w-full object-cover"
        />
        <AdContactButtons ad={resolvedAd} orientation="column" compact/>
      </span>
    </AdLink>
  );
};

export const SmallAdMarquee = ({ ads = [], className = "" }) => {
  const validAds = getAdsWithFallbacks(
    ads,
    ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE,
    4,
  );

  if (!validAds.length) return null;

  const marqueeAds = validAds.length > 1 ? [...validAds, ...validAds] : validAds;

  return (
    <div className={`overflow-hidden rounded-xl border border-[#e3e9f2] bg-white p-2 shadow-sm ${className}`}>
      <div className="mb-2 px-1 text-[10px] font-black uppercase tracking-wide text-[#8a96a8]">
        <LocalizedText>Sponsored</LocalizedText>
      </div>
      <div className="group flex overflow-hidden">
        <div className="flex min-w-full animate-[small-ad-marquee_26s_linear_infinite] gap-2 group-hover:[animation-play-state:paused]">
          {marqueeAds.map((ad, index) => {
            const creative = getAdCreative(ad);

            return (
              <AdLink
                key={`${ad._id || creative.url}-${index}`}
                ad={ad}
                className="relative h-[227px] w-40 shrink-0 overflow-hidden rounded-lg bg-[#eef3fb] sm:h-[340px] sm:w-60 lg:h-[425px] lg:w-[300px]"
                trackView={index < validAds.length}
              >
                <DealerPlanAdBadge badge={ad.dealerPlanBadge} className="right-1.5 top-1.5 h-7 min-w-7" />
                <ResponsiveAdImage
                  ad={ad}
                  alt={ad.name || "Advertisement"}
                  className="h-full w-full"
                />
                <AdContactButtons
                  ad={ad}
                  orientation="column"
                  compact
                />
              </AdLink>
            );
          })}
        </div>
      </div>
      <style jsx global>{`
        @keyframes small-ad-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
};

export const DealerCtaLink = ({ children, className = "", onClick }) => (
  <Link href="/become-a-dealer" onClick={onClick} className={className}>
    {children}
  </Link>
);
