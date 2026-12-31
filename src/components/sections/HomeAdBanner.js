"use client";

import { useLanguage } from "@/context/LanguageContext";
import ArabicFallbackCreative from "@/modules/advertisement/components/ArabicFallbackCreative";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

import apiClient from "@/services/apiClient";
import {
  AdContactButtons,
  hasAdContactActions,
} from "@/modules/advertisement/components/PublicAdPlacements";
import { trackAdvertisementClickApi } from "@/modules/advertisement/api/advertisementApi";
import {
  ADVERTISEMENT_FALLBACK_GROUPS,
  getAdvertisementFallbackAds,
  isFallbackAdvertisement,
} from "@/modules/advertisement/advertisementFallbacks";
import DealerPlanAdBadge from "@/modules/advertisement/components/DealerPlanAdBadge";

const getFallbackCreative = (ad) =>
  ad?.creatives?.desktop ||
  ad?.creatives?.tablet ||
  ad?.creatives?.mobile ||
  null;

const getResponsiveSources = (creatives = {}) => {
  const fallback =
    creatives.desktop || creatives.tablet || creatives.mobile || null;

  return {
    desktop: creatives.desktop?.url || fallback?.url || "",
    tablet: creatives.tablet?.url || creatives.desktop?.url || fallback?.url || "",
    mobile: creatives.mobile?.url || creatives.tablet?.url || fallback?.url || "",
  };
};

const HOME_BANNER_ASPECT_CLASS =
  "aspect-[68/25] sm:aspect-[1024/213] lg:aspect-[24/5]";

const HomeAdBanner = ({
  ad,
  ads = [],
  fallback,
  fallbackAds = [],
  eager = false,
  aspectClass = "",
  rotateMs = 12000,
}) => {
  const { language, st } = useLanguage();
  const bannerItems = useMemo(() => {
    const dynamicAds = (ads.length ? ads : ad ? [ad] : [])
      .map((item) => {
        const creative = getFallbackCreative(item);
        const sources = getResponsiveSources(item?.creatives);

        return {
          id: item?._id || item?.id,
          image: creative?.url,
          sources,
          href: item?.redirectTo || "#",
          alt: item?.name || item?.categoryLabel || "Homepage banner",
          dealerPlanBadge: item?.dealerPlanBadge || null,
          ad: item,
        };
      })
      .filter((item) => item.image && item.href);

    if (dynamicAds.length) {
      return dynamicAds;
    }

    const generatedFallbackAds = getAdvertisementFallbackAds(
      ADVERTISEMENT_FALLBACK_GROUPS.HOME_PAGE_BANNER,
    );
    const fallbackSourceAds = fallbackAds.length
      ? fallbackAds
      : generatedFallbackAds.length
        ? generatedFallbackAds
        : fallback
          ? [fallback]
          : [];

    return fallbackSourceAds
      .map((item, index) => {
        const creative = getFallbackCreative(item);
        const sources = creative ? getResponsiveSources(item?.creatives) : null;

        return {
          id: item._id || item.id || `fallback-home-${index}`,
          image: creative?.url || item.image,
          sources,
          href: item.redirectTo || item.href || "/profile/advertisements?create=1",
          alt: item.name || item.title || "Homepage banner",
          dealerPlanBadge: item?.dealerPlanBadge || null,
          ad: item,
        };
      })
      .filter((item) => item.image && item.href);
  }, [ad, ads, fallback, fallbackAds]);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeBannerIndex = bannerItems.length ? activeIndex % bannerItems.length : 0;
  const activeBanner = bannerItems[activeBannerIndex];

  useEffect(() => {
    if (bannerItems.length <= 1) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % bannerItems.length);
    }, rotateMs);

    return () => window.clearInterval(intervalId);
  }, [bannerItems.length, rotateMs]);

  useEffect(() => {
    if (!activeBanner?.id || String(activeBanner.id).startsWith("fallback-")) {
      return;
    }

    apiClient.post(`/advertisements/${activeBanner.id}/view`).catch(() => {});
  }, [activeBanner?.id]);

  if (!activeBanner) {
    return null;
  }

  const hasContactButtons = hasAdContactActions(activeBanner.ad);
  const BannerFrame = hasContactButtons ? "div" : "a";
  const bannerFrameProps = hasContactButtons
    ? {
        role: "group",
      }
    : {
        href: activeBanner.href,
        onClick: () => {
          if (!isFallbackAdvertisement(activeBanner.ad)) {
            trackAdvertisementClickApi(activeBanner.id, "REDIRECT");
          }
        },
      };

  return (
    <div>
      <BannerFrame
        {...bannerFrameProps}
        className={`relative block overflow-hidden rounded-lg bg-slate-100 shadow-sm ${
          aspectClass || HOME_BANNER_ASPECT_CLASS
        }`}
        aria-label={st(activeBanner.alt)}
      >
        {language === "ar" && isFallbackAdvertisement(activeBanner.ad) ? (
          <ArabicFallbackCreative />
        ) : activeBanner.sources ? (
          <picture className="absolute inset-0">
            <source media="(max-width: 639px)" srcSet={activeBanner.sources.mobile} />
            <source media="(max-width: 1023px)" srcSet={activeBanner.sources.tablet} />
            <img
              src={activeBanner.sources.desktop}
              alt={st(activeBanner.alt)}
              loading={eager ? "eager" : "lazy"}
              className="block h-full w-full object-cover"
            />
          </picture>
        ) : (
          <Image
            src={activeBanner.image}
            alt={st(activeBanner.alt)}
            fill
            sizes="(min-width: 1120px) 1120px, 100vw"
            className="object-cover"
            loading={eager ? "eager" : "lazy"}
          />
        )}
        <DealerPlanAdBadge badge={activeBanner.dealerPlanBadge} />
        {hasContactButtons ? (
          <AdContactButtons
            ad={activeBanner.ad}
            className="max-w-[70%]"
          />
        ) : null}
      </BannerFrame>

      {bannerItems.length > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-2" aria-label={st("Homepage banner slides")}>
          {bannerItems.map((item, index) => (
            <button
              key={item.id || item.image}
              type="button"
              onClick={() => setActiveIndex(index)}
              className="group grid h-6 w-7 place-items-center rounded-full"
              aria-current={index === activeBannerIndex}
              aria-label={language === "ar" ? `عرض اللافتة ${index + 1}` : `Show banner ${index + 1}`}
            >
              <span aria-hidden="true" className={`h-2.5 rounded-full transition-all ${
                index === activeBannerIndex ? "w-7 bg-blue-600" : "w-2.5 bg-slate-300 group-hover:bg-slate-400"
              }`} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default HomeAdBanner;
