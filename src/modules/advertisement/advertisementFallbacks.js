import { getUiAssetUrl } from "@/utils/uiAssets";

export const ADVERTISEMENT_CREATE_URL = "/profile/advertisements?create=1";

export const ADVERTISEMENT_FALLBACK_GROUPS = {
  HOME_PAGE_BANNER: "home-page-banner",
  LISTING_BANNER: "listing-banner",
  SMALL_ADVERTISEMENT_SPACE: "small-ad-banner",
};

// Generated from the verified S3 upload manifest. Keep each design number
// aligned across desktop, tablet and mobile; include the complete asset pool.
const fallbackFileNames = {
  "home-page-banner": {
    "desktop": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ],
    "tablet": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ],
    "mobile": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ]
  },
  "listing-banner": {
    "desktop": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ],
    "tablet": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ],
    "mobile": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp",
      "8.webp"
    ]
  },
  "small-ad-banner": {
    "desktop": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp"
    ],
    "tablet": [
      "1.webp",
      "2.webp",
      "3.webp",
      "4.webp",
      "5.webp",
      "6.webp",
      "7.webp"
    ],
    "mobile": [
      "1.png",
      "2.png",
      "3.png",
      "4.png",
      "5.png",
      "6.png",
      "7.png"
    ]
  }
};

const categoryByFallbackGroup = {
  [ADVERTISEMENT_FALLBACK_GROUPS.HOME_PAGE_BANNER]: "HOME_PAGE_BANNER",
  [ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER]: "LISTING_BANNER",
  [ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE]: "SMALL_ADVERTISEMENT_SPACE",
};

const titleByFallbackGroup = {
  [ADVERTISEMENT_FALLBACK_GROUPS.HOME_PAGE_BANNER]: "Advertise on the GulfInCart homepage",
  [ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER]: "Advertise across listing pages",
  [ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE]: "Advertise in small ad spaces",
};

const cachedHomepageFallback = {
  desktop: "/images/home-ad-desktop-73cc9db76e9d.webp",
  tablet: "/images/home-ad-tablet-47902ca42b73.webp",
  mobile: "/images/home-ad-mobile-b2e6b985822f.webp",
};

const getFallbackAssetUrl = (group, device, fileName) => {
  if (group === ADVERTISEMENT_FALLBACK_GROUPS.HOME_PAGE_BANNER && fileName === "1.webp") {
    return cachedHomepageFallback[device];
  }

  return getUiAssetUrl(`ui/advertisement-fallbacks/${group}/${device}/${fileName}`);
};

export const getAdvertisementFallbackAds = (group, limit) => {
  const files = fallbackFileNames[group];

  if (!files) return [];

  const count = Math.max(
    files.desktop.length,
    files.tablet.length,
    files.mobile.length,
  );
  const boundedCount = Number.isFinite(Number(limit))
    ? Math.min(count, Number(limit))
    : count;

  return Array.from({ length: boundedCount }, (_, index) => {
    const desktop = files.desktop[index % files.desktop.length];
    const tablet = files.tablet[index % files.tablet.length] || desktop;
    const mobile = files.mobile[index % files.mobile.length] || tablet;
    const id = `fallback-${group}-${index + 1}`;
    const title = titleByFallbackGroup[group] || "Advertise on GulfInCart";

    return {
      _id: id,
      id,
      isFallbackAdvertisement: true,
      category: categoryByFallbackGroup[group],
      categoryLabel: "Advertisement",
      name: title,
      redirectTo: ADVERTISEMENT_CREATE_URL,
      creatives: {
        desktop: {
          url: getFallbackAssetUrl(group, "desktop", desktop),
        },
        tablet: {
          url: getFallbackAssetUrl(group, "tablet", tablet),
        },
        mobile: {
          url: getFallbackAssetUrl(group, "mobile", mobile),
        },
      },
    };
  });
};

export const getFallbackAdsForCategory = (category, limit) => {
  const group = ADVERTISEMENT_FALLBACK_GROUPS[category];
  return group ? getAdvertisementFallbackAds(group, limit) : [];
};

export const isFallbackAdvertisement = (ad) =>
  Boolean(ad?.isFallbackAdvertisement || String(ad?._id || ad?.id || "").startsWith("fallback-"));

// Paid-ad limits apply only to paid campaigns. Fallback pools must retain every
// design, including when a page already supplied its generated fallback ads.
export const getAdsWithFallbacks = (ads = [], group, limit = 4) => {
  const validAds = ads.filter((ad) => {
    const creatives = ad?.creatives || {};
    return (creatives.desktop || creatives.tablet || creatives.mobile)?.url;
  });
  if (validAds.length) {
    return validAds.every(isFallbackAdvertisement)
      ? validAds
      : validAds.slice(0, limit);
  }
  return getAdvertisementFallbackAds(group);
};
