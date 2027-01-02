"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


/* eslint-disable @next/next/no-img-element */

import {
  ArrowUpDown,
  BarChart3,
  Building2,
  Camera,
  CalendarDays,
  Crown,
  ExternalLink,
  Grid3X3,
  Globe2,
  Image as ImageIcon,
  List,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  PlayCircle,
  Search,
  Shield,
  Star,
  Tag,
  Trophy,
  UserRound,
  X,
  Lock,
  CheckCircle2,
  BadgeCheck
} from "lucide-react";
import Link from "@/components/common/CountryLink";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import CountryCodeSelect from "@/components/common/CountryCodeSelect";
import MarketplaceCard from "@/components/cards/MarketplaceCard";
import {
  SERVICE_COUNTRIES,
  formatServicePrice,
  getDefaultCityForCountry,
  getServiceCountryCurrency,
  getServiceCountryCode,
} from "@/constants/serviceLocations";
import { useLocation } from "@/context/LocationContext";
import { useLanguage } from "@/context/LanguageContext";
import { getPublicAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import {
  AD_CATEGORIES,
  DESKTOP_LISTING_BANNER_EVERY,
  ListingBannerAd,
  ResponsiveInlineListingBanner,
  RotatingListingBanner,
  SmallAdCard,
  getIrregularSmallAdSlots,
  getListingBannerPlacementsForSlot,
} from "@/modules/advertisement/components/PublicAdPlacements";
import {
  ADVERTISEMENT_FALLBACK_GROUPS,
  getAdvertisementFallbackAds,
} from "@/modules/advertisement/advertisementFallbacks";
import SellerPhoneLink from "@/components/common/SellerPhoneLink";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { createSellerLeadApi } from "@/modules/leads/api/leadsApi";
import { formatPhoneNumber } from "@/utils/formatPhoneNumber";
import {
  getPublicSellerProfileApi,
  ratePublicDealerApi,
  recordPublicDealerProfileViewApi,
} from "@/modules/vehicleListing/api/vehicleListingApi";
import { isInitialPublicSellerQuery, PUBLIC_SELLER_PAGE_SIZE } from "@/modules/vehicleListing/api/publicSellerQuery";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import { buildListingPath } from "@/utils/seoSlug";
import { buildCategorySearchHref, CATEGORY_KEYS } from "@/modules/search/search.config";
import { FaFacebook, FaInstagram, FaTwitter } from "react-icons/fa";
import { GoTrophy } from "react-icons/go";

const formatCompactNumber = (value) =>
  new Intl.NumberFormat("en-US", {
    notation: Number(value || 0) >= 1000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(Number(value || 0));

const TOP_LISTING_BANNER_ROTATION_MS = 5000;

const getMemberSince = (value, language = "en") => {
  if (!value) return language === "ar" ? "عضو" : "Member";
  return new Intl.DateTimeFormat(language === "ar" ? "ar" : "en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(value));
};

const getInitials = (name = "") =>
  String(name || "Seller")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
const ENQUIRY_MESSAGE_LIMIT = 500;

const getInitialEnquiryForm = (user) => {
  const defaultCountry = SERVICE_COUNTRIES[0];
  const defaultCity = getDefaultCityForCountry(defaultCountry)?.name || defaultCountry.cities[0]?.name || "";

  return {
    name: user?.fullName || "",
    email: user?.email || "",
    countryIso: user?.currentCountryIso || user?.countryIso || defaultCountry.iso2,
    countryCode:
      user?.currentCountryCode ||
      user?.countryCode ||
      getServiceCountryCode(defaultCountry.iso2),
    phone: user?.phone || "",
    city: user?.currentCity || user?.locationCity || defaultCity,
    message: "I am interested in your listed vehicles. Please contact me.",
  };
};

const getCitiesForCountry = (countryIso) =>
  SERVICE_COUNTRIES.find((country) => country.iso2 === countryIso)?.cities || [];

const RATING_LABELS = {
  1: "Poor",
  1.5: "Poor",
  2: "Fair",
  2.5: "Fair",
  3: "Good",
  3.5: "Good",
  4: "Very Good",
  4.5: "Very Good",
  5: "Excellent",
};

const RATING_RULES = [
  "You can rate a dealer only once.",
  "Once submitted, your rating cannot be edited or removed.",
  "Rate honestly, based on your real experience with this dealer.",
  "Fake or abusive ratings may be removed by GulfInCart.",
];

const StarRow = ({ value, size = 18 }) => (
  <div className="flex items-center gap-0.5">
    {[ 1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        size={size}
        className={n <= value ? "text-amber-500" : "text-slate-200"}
        fill="currentColor"
      />
    ))}
  </div>
);

const DealerRatingModal = ({ dealerName, error, isSubmitting, onClose, onSubmit }) => {
  const [value, setValue] = useState(5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 px-3 py-4 sm:px-4">
      <div className="relative w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-500"
          aria-label="Close"
        >
          <X size={17} />
        </button>

        <div className="pr-8">
          <p className="text-xs font-black uppercase text-amber-500">Rate Dealer</p>
          <h2 className="mt-1 text-xl font-black text-slate-950">{dealerName}</h2>
        </div>

        {/* Instructions */}
        {/* <ul className="mt-4 space-y-2 rounded-xl border border-amber-100 bg-amber-50/60 p-3">
          {RATING_RULES.map((rule) => (
            <li key={rule} className="flex items-start gap-2 text-[12px] font-semibold text-slate-600">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-amber-500" />
              {rule}
            </li>
          ))}
        </ul> */}

        {/* Slider */}
        <div className="mt-6 text-center">
          <p className="text-5xl font-black text-slate-950">{value}</p>
          <div className="mt-2 flex justify-center">
            <StarRow value={value} size={24} />
          </div>
          <p className="mt-2 text-sm font-black text-amber-600">{RATING_LABELS[value]}</p>
        </div>

        <div className="mt-5 px-1">
          <input
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={value}
            disabled={isSubmitting}
            onChange={(event) => setValue(Number(event.target.value))}
            className="h-2 w-full cursor-pointer accent-amber-500"
            aria-label="Rating"
          />
          <div className="mt-1 flex justify-between text-[11px] font-bold text-slate-400">
            {[ 1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={n === value ? "text-amber-600" : ""}>
                {n}
              </span>
            ))}
          </div>
        </div>

        

        {error ? (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-600">{error}</p>
        ) : null}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 rounded-xl border border-[#e6ebf3] text-sm font-black text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={ isSubmitting}
            onClick={() => onSubmit(value)}
            className="h-11 rounded-xl bg-amber-500 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Submitting..." : "Submit Rating"}
          </button>
        </div>
      </div>
    </div>
  );
};

const SellerListingCard = ({ currency, listing, seller }) => {
  const { st } = useLanguage();
  const href = listing?.canonicalPath || buildListingPath(listing) || `/listing/${listing?.id}`;
  const meta = getListingCardMeta(listing);
  const title = getListingCardTitle(listing);

  return (
    <MarketplaceCard
      image={listing?.image || listing?.media?.featuredImage?.url || "/images/car1.png"}
      imageVariants={listing?.imageVariants || listing?.media?.featuredImage?.variants || []}
      href={href}
      isFeatured={listing?.isFeatured}
      isBumpedToTop={listing?.isBumpedToTop}
      title={title}
      price={formatServicePrice(listing?.price ?? listing?.pricing?.price, {
        currency,
        listingType: listing?.listingType,
        rentalPrices: listing?.rentalPrices || listing?.pricing?.rentalPrices,
      })}
      priceDetails={{
        value: listing?.price ?? listing?.pricing?.price,
        currency,
        listingType: listing?.listingType,
        rentalPrices: listing?.rentalPrices || listing?.pricing?.rentalPrices,
        isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
      }}
      isNegotiable={listing?.isNegotiable ?? listing?.pricing?.isNegotiable}
      meta={meta}
      location={listing?.location || listing?.country || st("Location not shared")}
      seller={
        listing?.seller ||
        listing?.dealer ||
        listing?.vehicleInfo?.sellerName ||
        listing?.owner?.fullName ||
        seller?.name
      }
      sellerHref={listing?.sellerPath || listing?.sellerCanonicalPath || seller?.canonicalPath || ""}
      sellerId={listing?.sellerId || listing?.owner?._id || seller?.id}
      sellerType={listing?.sellerType || (seller?.isDealer ? "dealer" : "")}
      sellerVerified={
        listing?.sellerVerified ||
        listing?.sellerType === "dealer" ||
        listing?.sellerType === "admin" ||
        seller?.isDealer ||
        Boolean(listing?.owner?.dealerProfile?.dealer || listing?.owner?.publicDealerId)
      }
      views={Number(listing?.views || listing?.viewCount || 0).toLocaleString("en-US")}
      publishedAt={listing?.publishedAt}
      listingId={listing?.id || listing?._id}
      isSaved={listing?.isSaved}
      isSold={listing?.isSold || listing?.status === "SOLD"}
      isExpired={listing?.isExpired || listing?.status === "EXPIRED"}
      className="rounded-lg"
    />
  );
};

const SellerEnquiryModal = ({
  error,
  form,
  isSubmitting,
  onChange,
  onClose,
  onSubmit,
  seller,
  success,
}) => {
  const cityOptions = getCitiesForCountry(form.countryIso);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 px-3 py-4 sm:px-4 sm:py-5">
      <div className="relative w-full max-w-[440px] rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-500"
          aria-label="Close"
        >
          <X size={17} />
        </button>

        {success ? (
          <div className="py-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <MessageSquare size={28} />
            </span>
            <h2 className="mt-5 text-xl font-black text-slate-950">Inquiry Sent</h2>
            <p className="mt-2 text-sm font-semibold text-slate-500">
              Your seller profile enquiry has been saved and sent to {seller.name}.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-11 w-full rounded-xl bg-[#2454ef] text-sm font-black text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="pr-8">
              <p className="text-xs font-black uppercase text-[#2454ef]">Contact Seller</p>
              <h2 className="mt-2 text-xl font-black text-slate-950">{seller.name}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                This inquiry is for the seller profile, not a specific vehicle.
              </p>
            </div>

            <div className="mt-5 grid gap-3">
              <label>
                <span className="text-xs font-black text-slate-700">Full Name</span>
                <input
                  value={form.name}
                  onChange={(event) => onChange("name", event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#2454ef]"
                />
              </label>
              <label>
                <span className="text-xs font-black text-slate-700">Email</span>
                <input
                  value={form.email}
                  onChange={(event) => onChange("email", event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#2454ef]"
                />
              </label>
              <div className="grid gap-3 min-[420px]:grid-cols-[150px_1fr]">
                <label>
                  <span className="text-xs font-black text-slate-700">Country</span>
                  <CountryCodeSelect
                    countries={SERVICE_COUNTRIES}
                    value={form.countryIso}
                    onChange={(countryIso) => {
                      const cities = getCitiesForCountry(countryIso);
                      onChange("countryIso", countryIso);
                      onChange("countryCode", getServiceCountryCode(countryIso));
                      onChange("city", cities[0]?.name || "");
                    }}
                    getCallingCode={getServiceCountryCode}
                    className="mt-1 h-11 rounded-xl border border-slate-200"
                  />
                </label>
                <label>
                  <span className="text-xs font-black text-slate-700">Phone</span>
                  <input
                    value={form.phone}
                    onChange={(event) => onChange("phone", event.target.value.replace(/[^\d]/g, ""))}
                    className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#2454ef]"
                  />
                </label>
              </div>
              <label>
                <span className="text-xs font-black text-slate-700">City</span>
                <select
                  value={form.city}
                  onChange={(event) => onChange("city", event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-[#2454ef]"
                >
                  {cityOptions.map((city) => (
                    <option key={city.name} value={city.name}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="text-xs font-black text-slate-700">Message</span>
                <textarea
                  value={form.message}
                  onChange={(event) =>
                    onChange("message", event.target.value.slice(0, ENQUIRY_MESSAGE_LIMIT))
                  }
                  maxLength={ENQUIRY_MESSAGE_LIMIT}
                  rows={4}
                  className="mt-1 w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold outline-none focus:border-[#2454ef]"
                />
                <span className={`mt-1 block text-right text-xs font-semibold ${
                  form.message.length >= ENQUIRY_MESSAGE_LIMIT ? "text-red-600" : "text-slate-400"
                }`}>
                  {form.message.length}/{ENQUIRY_MESSAGE_LIMIT} characters
                </span>
              </label>
            </div>

            {error ? (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-600">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-4 h-11 w-full rounded-xl bg-[#2454ef] text-sm font-black text-white disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? "Sending..." : "Send Inquiry"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const filterButtons = [
  { key: "all", label: "All", param: "categoryGroup" },
  { key: "vehicles", label: "Vehicles", param: "categoryGroup" },
  { key: "equipment", label: "Equipment", param: "categoryGroup" },
  { key: "USED", label: "Used", param: "condition" },
  { key: "NEW", label: "New", param: "condition" },
];

const sortOptions = [
  { value: "newest", label: "Newest First" },
  { value: "price-low", label: "Price Low" },
  { value: "price-high", label: "Price High" },
  { value: "views", label: "Most Viewed" },
];

const dealerPlanThemes = {
  pro: {
    label: "Pro Dealer",
    hero: "from-[#2f3d50] to-[#1e293b]",
    badge: "bg-white text-[#111827]",
    verified: "text-[#31d074]",
    logoBorder: "border-[#2f3d50]",
    badgeIcon: Star,
  },
  prestige: {
    label: "Prestige Dealer",
    hero: "from-[#2454ef] to-[#1f4bd8]",
    badge: "bg-white/15 text-white ring-1 ring-white/35",
    verified: "text-[#2454ef]",
    logoBorder: "border-[#2454ef]",
    badgeIcon: GoTrophy,
  },
  premium: {
    label: "Premium Dealer",
    hero: "from-[#ffa200] to-[#ff6a00]",
    badge: "bg-white/20 text-white ring-1 ring-white/30",
    verified: "text-[#ff9d00]",
    logoBorder: "border-[#ff9d00]",
    badgeIcon: Crown,
  },
};

const dayLabels = {
  sun: "Sunday",
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
};

const displayDayOrder = ["sun", "mon", "tue", "wed", "thu", "fri", "sat" ];
const dateDayOrder = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const getPlanTheme = (tier, themeColor = "") => {
  const fallback = dealerPlanThemes[tier] || dealerPlanThemes.pro;

  if (!themeColor) return fallback;

  return {
    ...fallback,
    hero: "",
    heroStyle: { background: `linear-gradient(135deg, ${themeColor}, ${themeColor}cc)` },
    verifiedStyle: { color: themeColor },
    logoBorder: "",
    logoBorderStyle: { borderColor: themeColor },
  };
};

const buildSocialHref = (network, value = "") => {
  const trimmed = String(value || "").trim();

  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const handle = trimmed.replace(/^@/, "");

  if (network === "instagram") return `https://instagram.com/${handle}`;
  if (network === "facebook") {
    return handle.includes(".") || handle.includes("/")
      ? `https://${handle.replace(/^\/+/, "")}`
      : `https://facebook.com/${handle}`;
  }
  if (network === "twitter") return `https://twitter.com/${handle}`;

  return trimmed;
};

const timeToMinutes = (value) => {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
};

const formatDealerHour = (hour) => {
  if (!hour?.open) return (<span className="font-medium text-red-500"><LocalizedText>{"Closed"}</LocalizedText></span>);
  if (hour.open24Hours) return "Open 24 Hours";
  if (!hour.opens && !hour.closes) return "Open";
  return `${hour.opens || ""} - ${hour.closes || ""}`.trim();
};

const isDealerOpenNow = (hours = []) => {
  const today = new Date();
  const currentDayIndex = today.getDay();
  const currentDay = dateDayOrder[currentDayIndex];
  const previousDay = dateDayOrder[(currentDayIndex + 6) % 7];
  const currentMinutes = today.getHours() * 60 + today.getMinutes();
  const byDay = Object.fromEntries((hours || []).map((hour) => [hour.day, hour]));

  const isOpenForDay = (hour, minutes, allowOvernightCarry = false) => {
    if (!hour?.open) return false;
    if (hour.open24Hours) return true;

    const opens = timeToMinutes(hour.opens);
    const closes = timeToMinutes(hour.closes);

    if (opens == null || closes == null) return false;
    if (opens === closes) return true;
    if (opens < closes) return !allowOvernightCarry && minutes >= opens && minutes < closes;

    return allowOvernightCarry ? minutes < closes : minutes >= opens;
  };

  return (
    isOpenForDay(byDay[currentDay], currentMinutes) ||
    isOpenForDay(byDay[previousDay], currentMinutes, true)
  );
};

const DealerContactCard = ({ seller, onOpenEnquiry }) => {
  const contactNumbers = [seller.phone, seller.phone2, seller.phone3].filter(Boolean);
  const whatsapp = seller.whatsapp || contactNumbers[0] || "";

  return (
    <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
      <p className="text-[11px] font-black uppercase text-slate-400"><LocalizedText>{"Contact Seller"}</LocalizedText></p>
      <button
        type="button"
        onClick={onOpenEnquiry}
        className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2454ef] text-sm font-black text-white hover:bg-blue-700"
      >
        <MessageSquare size={16} /><LocalizedText>{"Send Inquiry"}</LocalizedText></button>
      <div className="mt-3 grid gap-2">
        {contactNumbers.slice(0, 3).map((phone) => (
          <SellerPhoneLink key={phone} number={phone}
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#e6ebf3] px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-blue-50" />
        ))}
        <SellerPhoneLink number={whatsapp} whatsapp
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-green-200 bg-green-50/50 px-2 py-2 text-[11px] font-medium text-green-700" />
      </div>
      {seller.email ? (
        <SellerPhoneLink
          number={seller.email}
          email
          className="mt-2 flex h-10 items-center justify-center gap-2 rounded-lg border border-[#e6ebf3] text-[12px] font-black text-slate-700"
        />
      ) : null}
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#e6ebf3] bg-[#f8fafc] px-3 py-3 text-[12px] font-semibold text-slate-500">
        <Shield size={15} /><LocalizedText>{"Your details are protected by GulfInCart."}</LocalizedText></div>
    </section>
  );
};

const DealerHoursCard = ({ hours = [] }) => {
  const byDay = Object.fromEntries((hours || []).map((hour) => [hour.day, hour]));
  const rows = displayDayOrder
    .map((day) => byDay[day] || { day, open: false, open24Hours: false, opens: "", closes: "" });
  const openNow = isDealerOpenNow(rows);

  return (
    <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-black text-[#202124]">
          <CalendarDays size={16} className="text-[#2454ef]" /><LocalizedText>{"Working Hours"}</LocalizedText></h2>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${
          openNow ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
        }`}>
          {openNow ? "Open Now" : "Closed"}
        </span>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((hour) => (
          <div key={hour.day} className="flex items-center justify-between gap-4 text-[12px] font-semibold">
            <span className="text-slate-500">{dayLabels[hour.day] || hour.day}</span>
            <span className="text-right font-medium text-slate-700">{formatDealerHour(hour)}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

const DealerMapCard = ({ seller }) => (
  <section className="overflow-hidden rounded-lg border border-[#e6ebf3] bg-white shadow-sm">
    <div className="h-44 bg-[#edf3fb]">
      <div
        className="h-full w-full"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(36,84,239,.12) 1px, transparent 1px), linear-gradient(rgba(36,84,239,.12) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />
    </div>
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-[12px] font-bold text-slate-500">
      <span className="flex min-w-0 items-center gap-1.5">
        <MapPin size={14} className="shrink-0 text-[#2454ef]" />
        <span className="truncate">{seller.location}</span>
      </span>
      <a
        href={seller.mapsLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(seller.location || seller.name)}`}
        target="_blank"
        rel="noreferrer"
        className="shrink-0 text-[#2454ef]"
      ><LocalizedText>{"Directions"}</LocalizedText></a>
    </div>
  </section>
);

const DealerGallery = ({ images = [] }) => {
  const galleryImages = images
    .map((image) => image?.url || image)
    .filter(Boolean)
    .slice(0, 7);

  if (!galleryImages.length) return null;

  return (
    <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-black text-[#202124]">
          <ImageIcon size={16} className="text-[#2454ef]" /><LocalizedText>{"Showroom Gallery"}</LocalizedText></h2>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {galleryImages.map((image, index) => (
          <div
            key={`${image}-${index}`}
            className={`overflow-hidden rounded-lg bg-slate-100 ${index === 0 ? "col-span-2 row-span-2 aspect-[1.35]" : "aspect-square"}`}
          >
            <img src={image} alt="Showroom gallery" className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    </section>
  );
};

const DealerVideo = ({ seller }) => {
  if (!seller.showroomTourVideo?.url) return null;

  return (
    <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-black text-[#202124]">
        <PlayCircle size={16} className="text-[#2454ef]" /><LocalizedText>{"Showroom Tour Video"}</LocalizedText></h2>
      <video
        src={seller.showroomTourVideo.url}
        controls
        className="aspect-video w-full rounded-lg bg-black"
      />
    </section>
  );
};

const buildDealerGridItems = ({ listings, smallAds, bannerAds }) => {
  const items = [];
  const smallAdSlots = getIrregularSmallAdSlots(listings.length);
  let renderedCardSlots = 0;

  listings.forEach((listing, index) => {
    const listingPosition = index + 1;
    const listingKey = listing?.id || listing?._id || index;

    renderedCardSlots += 1;
    items.push({
      key: `listing-${listingKey}`,
      type: "listing",
      data: listing,
    });

    if (bannerAds.length) {
      getListingBannerPlacementsForSlot(renderedCardSlots).forEach((placement) => {
        items.push({
          ...placement,
          key: `banner-after-listing-${listingKey}-${placement.key}`,
          type: "banner",
          data: bannerAds[placement.index % bannerAds.length],
        });
      });
    }

    if (smallAdSlots.has(listingPosition) && smallAds.length) {
      renderedCardSlots += 1;
      items.push({
        key: `small-ad-${listingKey}-${renderedCardSlots}`,
        type: "small",
        data: smallAds[index % smallAds.length],
      });

      if (bannerAds.length) {
        getListingBannerPlacementsForSlot(renderedCardSlots).forEach((placement) => {
          items.push({
            ...placement,
            key: `banner-after-small-ad-${listingKey}-${placement.key}`,
            type: "banner",
            data: bannerAds[placement.index % bannerAds.length],
          });
        });
      }
    }
  });

  return items;
};

const DealerListingsGrid = ({
  listings = [],
  smallAds = [],
  bannerAds = [],
  currency,
  seller,
  viewMode,
}) => {
  const items = buildDealerGridItems({ listings, smallAds, bannerAds });

  if (!items.length) return null;

  const isList = viewMode === "list";
  const smallAdSlots = getIrregularSmallAdSlots(listings.length);
  const listingGridSlotCount = listings.length + (smallAds.length ? smallAdSlots.size : 0);
  const fallbackBannerAd = bannerAds[0] || null;

  return (
    <section
      className={`mt-7 grid gap-2 sm:gap-4 ${
        isList ? "grid-cols-1" : "grid-flow-row-dense grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
      }`}
    >
      {items.map((item) => {
        if (item.type === "banner") {
          return (
            <div
              key={item.key}
              className={isList ? item.className : `col-span-full ${item.className || ""}`}
            >
              {isList ? (
                <ListingBannerAd ad={item.data} className="rounded-lg" />
              ) : (
                <ResponsiveInlineListingBanner
                  ads={[item.data]}
                  className="rounded-lg"
                />
              )}
            </div>
          );
        }

        if (item.type === "small") {
          return (
            <div key={item.key} className="flex">
              <SmallAdCard
                ad={item.data}
                className={`h-full w-full ${isList ? "min-h-[220px]" : ""}`}
              />
            </div>
          );
        }

        return (
          <SellerListingCard
            key={item.key}
            currency={currency}
            listing={item.data}
            seller={seller}
          />
        );
      })}
      {listingGridSlotCount < DESKTOP_LISTING_BANNER_EVERY && fallbackBannerAd ? (
        <div className="col-span-full">
          <ListingBannerAd ad={fallbackBannerAd} className="rounded-lg" />
        </div>
      ) : null}
    </section>
  );
};


const DealerProfileView = ({
  adPlacements,
  activeTopListingAdIndex,
  isLoading,
  listings,
  locationText,
  openEnquiry,
  pagination,
  query,
  seller,
  selectedCurrency,
  setSearchInput,
  setViewMode,
  searchInput,
  stats,
  submitSearch,
  submitRating,
  updateQuery,
  viewMode,
  ratingError,
  isSubmittingRating,
  resetRatingError,
}) => {
  const { st } = useLanguage();
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const theme = getPlanTheme(seller.dealerPlan?.tier, seller.dealerPlan?.themeColor);
  const BadgeIcon = theme.badgeIcon || Building2;
  const canShowWebsite = Boolean(seller.dealerPlan?.businessFeatures?.websiteLink);
  const canShowSocialMedia = Boolean(seller.dealerPlan?.businessFeatures?.socialMediaLinks);
  const socialLinks = canShowSocialMedia
    ? [
        {
          key: "instagram",
          label: seller.instagram,
          href: buildSocialHref("instagram", seller.instagram),
          Icon: FaInstagram,
        },
        {
          key: "facebook",
          label: seller.facebook,
          href: buildSocialHref("facebook", seller.facebook),
          Icon: FaFacebook,
        },
        {
          key: "twitter",
          label: seller.twitter,
          href: buildSocialHref("twitter", seller.twitter),
          Icon: FaTwitter,
        },
      ].filter((item) => item.label && item.href)
    : [];
  const ratingAverage = Number(seller.rating?.average || 0);
  const ratingCount = Number(seller.rating?.count || 0);
  const listingBannerAds = (adPlacements.listing || []).length
    ? (adPlacements.listing || []).slice(0, 4)
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);
  const smallAds = (adPlacements.small || []).length
    ? adPlacements.small
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE);
  const hasShowroomMedia =
    (Array.isArray(seller.showroomGallery) && seller.showroomGallery.length > 0) ||
    Boolean(seller.showroomTourVideo?.url);

      const handleConfirmRating = async (value) => {
    const ok = await submitRating(value);
    if (ok) setIsRatingOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <div className="border-b border-[#e8edf5] bg-white">
        <div className="site-container py-4">
          <nav className="flex items-center gap-2 text-sm font-semibold text-slate-400">
            <Link href="/">{st("Home")}</Link>
            <span>/</span>
            <Link href="/search">{st("Listings")}</Link>
            <span>/</span>
            <span className="text-slate-700">{seller.name}</span>
          </nav>
        </div>
      </div>

      <main className="site-container py-7">
        <section
          className={`rounded-lg bg-gradient-to-r ${theme.hero} px-4 py-8 text-center text-white shadow-sm sm:px-6 sm:py-9`}
          style={theme.heroStyle}
        >
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-black ${theme.badge}`}>
            <BadgeIcon size={14} className="fill-current" />
            {st(theme.label)}
          </span>
          <h1 className="mt-3 break-words text-2xl font-black">{seller.name}</h1>
          <p className="mt-1 text-sm font-semibold text-white/70">
            {seller.city } - {st("Est.")} {seller.establishedYear || new Date(seller.memberSince).getFullYear()}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-black">
            <Star size={16} fill="currentColor" />
            {ratingAverage ? ratingAverage.toFixed(1) : "0.0"} ({ratingCount}<LocalizedText>{" ratings)"}</LocalizedText></div>
        </section>

        <section className="mt-5 rounded-lg border border-[#e6ebf3] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 ${theme.logoBorder || "border-[#d9e2f2]"} bg-white text-xl font-black text-[#2454ef]`}
                style={theme.logoBorderStyle}
              >
                {seller.profileImage?.url ? (
                  <img src={seller.profileImage.url} alt={seller.name} className="h-full w-full object-cover" />
                ) : (
                  getInitials(seller.name)
                )}
              </div>
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-black text-[#202124] sm:text-xl">
                  <span className="min-w-0 break-words">{seller.name}</span>
                   <BadgeCheck
      size={24}
      fill="#22c55e"   // green badge
      stroke="#ffffff" // white checkmark
      strokeWidth={2}
    />
                  <span
                    className={`rounded-full bg-gradient-to-r ${theme.hero} px-3 py-1 text-[11px] font-black text-white`}
                    style={theme.heroStyle}
                  >
                    <BadgeIcon size={12} className="mr-1 inline fill-current" />
                    {st(theme.label)}
                  </span>
                </h2>
                <p className="mt-2 break-words text-sm font-semibold text-slate-500 sm:truncate">
                   {locationText}
                </p>
              </div>
            </div>
            <div className="grid min-w-0 gap-1 text-[12px] font-bold text-[#2454ef] sm:text-right">
              {canShowWebsite && seller.website ? (
                <a href={seller.website} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 break-all sm:justify-end">
                  <Globe2 size={16} />
                  {seller.website.replace(/^https?:\/\//, "")}
                </a>
              ) : null}
              {socialLinks.find((item) => item.key === "instagram") ? (
                <a href={socialLinks.find((item) => item.key === "instagram").href} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 break-all sm:justify-end">
                  <FaInstagram   size={16} />
                  {seller.instagram}
                </a>
              ) : null}
               {socialLinks.find((item) => item.key === "facebook") ? (
                <a href={socialLinks.find((item) => item.key === "facebook").href} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 break-all sm:justify-end">
                  <FaFacebook   size={16} />
                    {seller.facebook}
                  </a>
                ) : null}
                 {socialLinks.find((item) => item.key === "twitter") ? (
                <a href={socialLinks.find((item) => item.key === "twitter").href} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 break-all sm:justify-end">
                  <FaTwitter   size={16} />
                    {seller.twitter}
                  </a>
                ) : null}
            </div>
          </div>
        </section>

        <section className="mt-5 grid grid-cols-4 divide-x divide-[#e6ebf3] rounded-xl border border-[#e6ebf3] bg-white py-4 shadow-sm sm:py-5 lg:py-6">
  {[
  { label: "Active Listings", short: "Listings", value: stats.totalListings || 0, Icon: Tag },
  { label: "Profile Views", short: "Views", value: formatCompactNumber(stats.totalViews), Icon: BarChart3 },
  { label: "Rating", short: "Rating", value: ratingAverage ? ratingAverage.toFixed(1) : "0.0", Icon: Star },
  {
    label: "Est. Year",
    short: "Est.",
    value: seller.establishedYear || new Date(seller.memberSince).getFullYear(),
    Icon: CalendarDays,
  },
].map(({ label, short, value, Icon }) => (
    <div
      key={label}
      className="flex min-w-0 flex-col items-center justify-center gap-1.5 px-1.5 text-center sm:px-3 lg:flex-row lg:justify-center lg:gap-4 lg:text-left"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#2454ef] sm:h-10 sm:w-10 lg:h-12 lg:w-12">
        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px] lg:h-5 lg:w-5" />
      </span>

      <div className="min-w-0">
        <p className="truncate text-lg font-black leading-tight text-[#2454ef] sm:text-2xl lg:text-3xl">
          {value}
        </p>
        <p className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs lg:text-sm">
          <span className="sm:hidden">{st(short)}</span>
          <span className="hidden sm:inline">{st(label)}</span>
        </p>
      </div>
    </div>
  ))}
</section>

        <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
              <h2 className="text-sm font-black text-[#202124]">{st("About the Business")}</h2>
              <p className="mt-3 text-sm font-medium leading-7 text-slate-600">{seller.about}</p>
              {canShowWebsite && seller.website ? (
                <a href={seller.website} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-[12px] font-black text-[#2454ef]">
                  {st("Visit Website")}
                  <ExternalLink size={13} />
                </a>
              ) : null}
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-[#202124]">
                {st("Listings")} <span className="text-slate-400">({pagination.totalItems || 0})</span>
              </h2>
              <form onSubmit={submitSearch} className="relative w-full sm:max-w-[260px]">
                <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={st("Search listings...")}
                  className="h-9 w-full rounded-full border border-[#e6ebf3] bg-white pl-10 pr-4 text-[12px] font-semibold outline-none focus:border-[#2454ef]"
                />
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={query.sort}
                onChange={(event) => updateQuery({ sort: event.target.value, page: 1 })}
                className="h-9 rounded-lg border border-[#e6ebf3] bg-white px-3 text-[12px] font-black text-slate-700 outline-none"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>{st(option.label)}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${viewMode === "grid" ? "bg-[#2454ef] text-white" : "border border-[#e6ebf3] bg-white text-slate-500"}`}
              >
                <Grid3X3 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${viewMode === "list" ? "bg-[#2454ef] text-white" : "border border-[#e6ebf3] bg-white text-slate-500"}`}
              >
                <List size={15} />
              </button>
              <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
                {filterButtons.slice(0, 4).map((filter) => {
                  const isActive =
                    filter.param === "categoryGroup"
                      ? query.categoryGroup === filter.key
                      : query.condition === filter.key;

                  return (
                    <button
                      key={`${filter.param}-${filter.key}`}
                      type="button"
                      onClick={() => updateQuery({ [filter.param]: filter.key, page: 1 })}
                      className={`h-8 rounded-full px-4 text-[12px] font-black ${isActive ? "bg-[#2454ef] text-white" : "border border-[#e6ebf3] bg-white text-slate-500"}`}
                    >
                      {st(filter.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            <RotatingListingBanner
              ads={listingBannerAds}
              activeIndex={activeTopListingAdIndex}
              className="mt-5"
            />
            {isLoading ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="h-64 animate-pulse rounded-lg border border-[#e6ebf3] bg-white" />
                ))}
              </div>
            ) : (
              <DealerListingsGrid
                listings={listings}
                smallAds={smallAds}
                bannerAds={listingBannerAds}
                currency={selectedCurrency}
                seller={seller}
                viewMode={viewMode}
              />
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-[88px] lg:self-start">
            <DealerContactCard seller={seller} onOpenEnquiry={openEnquiry} />
            <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
  <h2 className="flex items-center gap-2 text-sm font-black text-[#202124]">
    <Star size={16} className="text-amber-500" fill="currentColor" />
    {st("Dealer Rating")}
  </h2>

  <div className="mt-3 flex items-center gap-3">
    <p className="text-3xl font-black text-[#202124]">
      {ratingAverage ? ratingAverage.toFixed(1) : "0.0"}
    </p>
    <div>
      <StarRow value={Math.round(ratingAverage)} />
      <p className="mt-1 text-[11px] font-semibold text-slate-400">
        {ratingCount}<LocalizedText>{" ratings"}</LocalizedText></p>
    </div>
  </div>

  {seller.hasRated ? (
    <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-600">
      <Lock size={14} />
      {st("You have already rated this dealer.")}
    </div>
  ) : (
    <button
      type="button"
      onClick={() => {
        resetRatingError();
        setIsRatingOpen(true);
      }}
      className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-amber-500 text-sm font-black text-white hover:bg-amber-600"
    >
      <Star size={15} />
      {st("Rate this Dealer")}
    </button>
  )}
</section>
            <DealerHoursCard hours={seller.hours} />
            <DealerMapCard seller={seller} />
            <section className="rounded-lg border border-[#e6ebf3] bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#202124]">
                <MapPin size={16} className="text-[#2454ef]" />
                {st("Location")}
              </h2>
              <p className="mt-4 text-[12px] font-black text-slate-700">{st("Main Showroom")}</p>
              <p className="mt-1 text-[12px] font-semibold text-slate-500">{seller.address || locationText}</p>
            </section>
          </aside>
        </section>

        {hasShowroomMedia ? (
          <section className="mt-10 grid gap-5">
            <DealerGallery images={seller.showroomGallery} />
            <DealerVideo seller={seller} />
          </section>
        ) : null}

        {pagination.totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={!pagination.hasPreviousPage}
              onClick={() => updateQuery({ page: Math.max(1, query.page - 1) })}
              className="h-10 rounded-lg border border-[#e6ebf3] bg-white px-4 text-sm font-black text-slate-600 disabled:opacity-40"
            >
              {st("Previous")}
            </button>
            <span className="text-sm font-bold text-slate-500">{st("Page")} {pagination.page} {st("of")} {pagination.totalPages}</span>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => updateQuery({ page: query.page + 1 })}
              className="h-10 rounded-lg border border-[#e6ebf3] bg-white px-4 text-sm font-black text-slate-600 disabled:opacity-40"
            >
              {st("Next")}
            </button>
          </div>
        ) : null}
      </main>
      {isRatingOpen && !seller.hasRated ? (
        <DealerRatingModal
          dealerName={seller.name}
          error={ratingError}
          isSubmitting={isSubmittingRating}
          onClose={() => setIsRatingOpen(false)}
          onSubmit={handleConfirmRating}
        />
      ) : null}

    </div>
  );
};

const SellerProfilePage = ({ initialData, initialLanguage }) => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { selectedCountry } = useLocation();
  const { language, st } = useLanguage();
  const sellerId = params?.sellerId;
  const dealerUserId = initialData?.seller?.isPlatform ? null : initialData?.seller?.id;
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);

  const [response, setResponse] = useState(null);
  const [profileViews, setProfileViews] = useState(null);
  const [viewMode, setViewMode] = useState("grid");
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState(() => getInitialEnquiryForm(user));
  const [enquiryError, setEnquiryError] = useState("");
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [adPlacements, setAdPlacements] = useState({
    small: [],
    listing: [],
  });
  const [activeTopListingAdIndex, setActiveTopListingAdIndex] = useState(0);

  // The selected country picks the dealer's office and cars for that country
  // (e.g. AutoMax UAE vs KSA); dealers with no cars there show everything.
  const selectedCountryName = selectedCountry?.name || "";
  const query = useMemo(
    () => ({
      page: Number(searchParams.get("page") || 1),
      q: searchParams.get("q") || "",
      categoryGroup: searchParams.get("categoryGroup") || "all",
      condition: searchParams.get("condition") || "all",
      sort: searchParams.get("sort") || "newest",
      limit: PUBLIC_SELLER_PAGE_SIZE,
      ...(selectedCountryName ? { country: selectedCountryName } : {}),
    }),
    [searchParams, selectedCountryName],
  );

  const profileKey = JSON.stringify([sellerId, language, isAuthenticated, user?._id || user?.id]);
  const requestKey = JSON.stringify(query);
  const initialGuestData = !isAuthenticated && initialLanguage === language ? initialData : null;
  const canUseInitialData = Boolean(initialGuestData && isInitialPublicSellerQuery(query));
  const profileResponse = response?.profileKey === profileKey ? response : null;
  const currentResponse = profileResponse?.key === requestKey ? profileResponse : null;
  const data = canUseInitialData ? initialGuestData : currentResponse?.data;
  const error = currentResponse?.error || "";
  const isLoading = !data && !error;
  const profileData = data || (isLoading ? profileResponse?.data || initialGuestData : null);

  const updateQuery = (patch) => {
    const next = new URLSearchParams(searchParams.toString());

    Object.entries(patch).forEach(([key, value]) => {
      if (!value || value === "all" || (key === "page" && Number(value) === 1)) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });

    const href = `/seller/${sellerId}${next.size ? `?${next}` : ""}`;
    if (href !== window.location.pathname + window.location.search) {
      window.history.pushState(null, "", href);
    }
  };

  useEffect(() => {
    if (!sellerId || isAuthLoading || canUseInitialData) return;
    let isActive = true;

    const loadSeller = async () => {
      try {
        const result = await getPublicSellerProfileApi(sellerId, query);
        if (!result?.seller) throw new Error("Unable to load seller profile.");

        if (isActive) {
          setResponse({ profileKey, key: requestKey, data: result });
        }
      } catch (loadError) {
        if (isActive) {
          setResponse({
            profileKey,
            key: requestKey,
            error: loadError.response?.data?.message || loadError.message || "Unable to load seller profile.",
          });
        }
      }
    };

    void loadSeller();

    return () => {
      isActive = false;
    };
  }, [sellerId, query, profileKey, requestKey, canUseInitialData, isAuthLoading]);

  useEffect(() => {
    if (!dealerUserId || isAuthLoading) return;
    let isActive = true;

    recordPublicDealerProfileViewApi(dealerUserId)
      .then(({ totalViews }) => {
        if (isActive) setProfileViews({ dealerUserId, totalViews });
      })
      .catch(() => {
        // The profile response already includes the count if tracking fails.
      });

    return () => {
      isActive = false;
    };
  }, [dealerUserId, isAuthLoading]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setSearchInput(searchParams.get("q") || "");
    });
  }, [searchParams]);

  useEffect(() => {
    let isActive = true;
    const sellerUserId = profileData?.seller?.id;

    const loadAdvertisements = async () => {
      if (!sellerUserId || String(sellerUserId).toLowerCase() === "gulfincart") {
        setAdPlacements({ small: [], listing: [] });
        return;
      }

      try {
        const ads = await getPublicAdvertisementsApi({
          category: [
            AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE,
            AD_CATEGORIES.LISTING_BANNER,
          ].join(","),
          createdByUser: sellerUserId,
          limit: 100,
          lang: language,
        });

        if (!isActive) return;

        const items = ads?.items || [];
        setAdPlacements({
          small: items.filter((ad) => ad.category === AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE),
          listing: items.filter((ad) => ad.category === AD_CATEGORIES.LISTING_BANNER),
        });
      } catch {
        if (isActive) {
          setAdPlacements({ small: [], listing: [] });
        }
      }
    };

    void loadAdvertisements();

    return () => {
      isActive = false;
    };
  }, [profileData?.seller?.id, language]);

  useEffect(() => {
    const totalTopListingAds = adPlacements.listing.length
      ? Math.min(adPlacements.listing.length, 4)
      : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER).length;

    if (totalTopListingAds <= 1) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveTopListingAdIndex((index) => (index + 1) % totalTopListingAds);
    }, TOP_LISTING_BANNER_ROTATION_MS);

    return () => window.clearInterval(intervalId);
  }, [adPlacements.listing.length]);

  const seller = profileData?.seller || {};
  const isPlatformSeller = Boolean(seller.isPlatform) || String(seller.id || sellerId).toLowerCase() === "gulfincart";
  const stats = profileData?.stats || {};
  const displayedStats = profileViews && profileViews.dealerUserId === seller.id
    ? { ...stats, totalViews: Math.max(stats.totalViews ?? 0, profileViews.totalViews) }
    : stats;
  const listings = data?.items || [];
  const pagination = data?.pagination || {};
  const locationText = seller.location || st("Location available on request");
  const listingBannerAds = adPlacements.listing.length
    ? adPlacements.listing.slice(0, 4)
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);
  const smallAds = adPlacements.small.length
    ? adPlacements.small
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE);
  const shouldUseDealerProfile = Boolean(seller.isDealer && seller.dealerPlan?.tier);

  const submitSearch = (event) => {
    event.preventDefault();
    updateQuery({ q: searchInput.trim(), page: 1 });
  };

  const redirectToSignIn = () => {
    router.push(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  };

  const openEnquiry = () => {
    if (!isAuthenticated) {
      redirectToSignIn();
      return;
    }
    setEnquiryForm(getInitialEnquiryForm(user));
    setEnquiryError("");
    setEnquirySuccess(false);
    setIsEnquiryOpen(true);
  };

  const updateEnquiryField = (field, value) => {
    setEnquiryForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const submitSellerEnquiry = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      redirectToSignIn();
      return;
    }

    try {
      setIsSubmittingEnquiry(true);
      setEnquiryError("");
      await createSellerLeadApi(seller.id || sellerId, {
        ...enquiryForm,
        phone: enquiryForm.phone.replace(/\D/g, ""),
      });
      setEnquirySuccess(true);
    } catch (submitError) {
      setEnquiryError(
        submitError.response?.data?.message ||
          submitError.message ||
          "Unable to send seller enquiry.",
      );
    } finally {
      setIsSubmittingEnquiry(false);
    }
  };

  const submitDealerRating = async (rating) => {
    if (!user) {
      setRatingError("Please login to rate this dealer.");
      return false;
    }

    try {
      setIsSubmittingRating(true);
      setRatingError("");
      const result = await ratePublicDealerApi(seller.id || sellerId, rating);

      setResponse((current) => current?.profileKey === profileKey && current.data ? {
        ...current,
        data: {
          ...current.data,
          seller: {
            ...current.data.seller,
            rating: result.rating,
            hasRated: true,
          },
        },
      } : current);
      return true;
    } catch (submitError) {
      setRatingError(
        submitError.response?.data?.message ||
          submitError.message ||
          "Unable to save rating.",
      );
      return false;
    } finally {
      setIsSubmittingRating(false);
    }
  };

  if (shouldUseDealerProfile) {
    return (
      <>
        <DealerProfileView
          adPlacements={adPlacements}
          activeTopListingAdIndex={activeTopListingAdIndex}
          isLoading={isLoading}
          listings={listings}
          locationText={locationText}
          openEnquiry={openEnquiry}
          pagination={pagination}
          query={query}
          seller={seller}
          selectedCurrency={selectedCurrency}
          setSearchInput={setSearchInput}
          setViewMode={setViewMode}
          searchInput={searchInput}
          stats={displayedStats}
          submitSearch={submitSearch}
          submitRating={submitDealerRating}
          updateQuery={updateQuery}
          viewMode={viewMode}
          ratingError={ratingError}
          isSubmittingRating={isSubmittingRating}
          resetRatingError={() => setRatingError("")}
        />
        {isAuthenticated && isEnquiryOpen ? (
          <SellerEnquiryModal
            error={enquiryError}
            form={enquiryForm}
            isSubmitting={isSubmittingEnquiry}
            onChange={updateEnquiryField}
            onClose={() => setIsEnquiryOpen(false)}
            onSubmit={submitSellerEnquiry}
            seller={seller}
            success={enquirySuccess}
          />
        ) : null}
      </>
    );
  }

  if (isLoading && !profileData) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] px-4 py-10">
        <div className="site-container grid animate-pulse gap-6 lg:grid-cols-[330px_1fr]">
          <div className="h-[620px] rounded-2xl bg-white" />
          <div className="h-[720px] rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[560px] items-center justify-center bg-[#f5f7fb] px-4">
        <div className="rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-black text-slate-950"><LocalizedText>{"Seller not available"}</LocalizedText></h1>
          <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>
          <Link
            href="/search"
            className="mt-5 inline-flex h-11 items-center rounded-xl bg-[#2454ef] px-6 text-sm font-black text-white"
          ><LocalizedText>{"Browse Listings"}</LocalizedText></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <div className="border-b border-[#e8edf5] bg-white">
        <div className="site-container py-4">
          <nav className="flex items-center gap-2 text-sm font-semibold text-slate-400">
            <Link href="/"><LocalizedText>{"Home"}</LocalizedText></Link>
            <span>/</span>
            <Link href="/search"><LocalizedText>{"Listings"}</LocalizedText></Link>
            <span>/</span>
            <span className="text-slate-700">{seller.name}</span>
          </nav>
        </div>
      </div>

      <main className="site-container grid gap-5 py-5 sm:py-7 lg:grid-cols-[330px_1fr] lg:gap-6">
        <aside className="space-y-5">
          <section className="rounded-2xl border border-[#e6ebf3] bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-2xl font-black text-[#2454ef] ring-4 ring-blue-50">
              {seller.profileImage?.url ? (
                <img
                  src={seller.profileImage.url}
                  alt={seller.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                isPlatformSeller ? "G" : getInitials(seller.name)
              )}
            </div>
            <h1 className="mt-5 break-words text-xl font-black text-[#202124]">{seller.name}</h1>
            {isPlatformSeller ? (
              <p className="mx-auto mt-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-black uppercase text-[#2454ef]"><LocalizedText>{"Official Premium Owner"}</LocalizedText></p>
            ) : null}
            {seller.companyName && seller.companyName !== seller.name ? (
              <p className="mt-1 text-sm font-semibold text-blue-500">{seller.companyName}</p>
            ) : null}
            <p className="mt-5 flex items-center justify-center gap-2 break-words text-sm font-semibold text-slate-500">
              <MapPin size={15} />
              {locationText}
            </p>
            <p className="mt-2 text-xs font-semibold text-slate-400">
              {st("Member since")} {getMemberSince(seller.memberSince, language)}
            </p>
          </section>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#e6ebf3] bg-white p-5 text-center shadow-sm">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2454ef]">
                <Tag size={18} />
              </span>
              <p className="mt-4 text-2xl font-black text-[#202124]">
                {stats.totalListings || 0}
              </p>
              <p className="text-xs font-semibold text-slate-500"><LocalizedText>{"Listings"}</LocalizedText></p>
            </div>
            <div className="rounded-2xl border border-[#e6ebf3] bg-white p-5 text-center shadow-sm">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2454ef]">
                <BarChart3 size={18} />
              </span>
              <p className="mt-4 text-2xl font-black text-[#202124]">
                {formatCompactNumber(displayedStats.totalViews)}
              </p>
              <p className="text-xs font-semibold text-slate-500">
                <LocalizedText>{isPlatformSeller ? "Total Views" : "Profile Views"}</LocalizedText>
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-[#e6ebf3] bg-white p-5 shadow-sm">
            <p className="text-xs font-black uppercase text-slate-400"><LocalizedText>{"Contact Seller"}</LocalizedText></p>
            {isPlatformSeller ? (
              <Link
                href={buildCategorySearchHref(CATEGORY_KEYS.DEALERS)}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2454ef] text-sm font-black text-white"
              ><LocalizedText>{"Browse GulfInCart Inventory"}</LocalizedText></Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    openEnquiry();
                  }}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2454ef] text-sm font-black text-white"
                >
                  <MessageSquare size={16} /><LocalizedText>{"Send Inquiry"}</LocalizedText></button>
                <div className="mt-3 grid grid-cols-2 gap-1">
                  <SellerPhoneLink number={seller.phone}
                    className="flex min-h-12 items-center justify-center gap-1 rounded-xl border border-[#e6ebf3] px-2 py-2 text-xs font-black text-slate-700" />
                  <a
                    href={seller.email ? `mailto:${seller.email}` : undefined}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e6ebf3] text-xs font-black text-slate-700"
                  >
                    <Mail size={14} /><LocalizedText>{"Email"}</LocalizedText></a>
                </div>
              </>
            )}
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#e6ebf3] bg-[#f8fafc] px-3 py-3 text-xs font-semibold text-slate-500">
              <Shield size={15} /><LocalizedText>{"Your details are protected by GulfInCart."}</LocalizedText></div>
          </section>

          <section className="rounded-2xl border border-[#e6ebf3] bg-white p-5 shadow-sm">
            <h2 className="font-black text-[#202124]"><LocalizedText>{"About the Seller"}</LocalizedText></h2>
            <p className="mt-3 text-sm font-medium leading-7 text-slate-600">
              {seller.about}
            </p>
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#e6ebf3] bg-white shadow-sm">
            <div className="h-40 bg-[#eaf1f8]">
              <div
                className="h-full w-full opacity-80"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, rgba(36,84,239,.08) 1px, transparent 1px), linear-gradient(rgba(36,84,239,.08) 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
              />
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-xs font-bold text-slate-500">
              <span className="flex items-center gap-1.5">
                <MapPin size={14} />
                {locationText}
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationText)}`}
                target="_blank"
                rel="noreferrer"
                className="text-[#2454ef]"
              ><LocalizedText>{"Directions"}</LocalizedText></a>
            </div>
          </section>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-[#202124]">
                {st("All Listings")}{" "}
                <span className="text-slate-400">({pagination.totalItems || 0})</span>
              </h2>
            </div>
            <form onSubmit={submitSearch} className="relative w-full sm:max-w-[260px]">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={st("Search listings...")}
                className="h-11 w-full rounded-2xl border border-[#e6ebf3] bg-white pl-11 pr-4 text-sm font-semibold outline-none focus:border-[#2454ef]"
              />
            </form>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <select
              value={query.sort}
              onChange={(event) => updateQuery({ sort: event.target.value, page: 1 })}
              className="h-9 rounded-xl border border-[#e6ebf3] bg-white px-3 text-xs font-black text-slate-700 outline-none"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {st(option.label)}
                </option>
              ))}
            </select>
            <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#e6ebf3] bg-white px-3 text-xs font-black text-slate-600">
              <ArrowUpDown size={13} />
              {st("Filter")}
            </span>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                viewMode === "grid" ? "bg-[#2454ef] text-white" : "border border-[#e6ebf3] bg-white text-slate-500"
              }`}
            >
              <Grid3X3 size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                viewMode === "list" ? "bg-[#2454ef] text-white" : "border border-[#e6ebf3] bg-white text-slate-500"
              }`}
            >
              <List size={15} />
            </button>
            <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
              {filterButtons.map((filter) => {
                const isActive =
                  filter.param === "categoryGroup"
                    ? query.categoryGroup === filter.key
                    : query.condition === filter.key;

                return (
                  <button
                    key={`${filter.param}-${filter.key}`}
                    type="button"
                    onClick={() =>
                      updateQuery({
                        [filter.param]: filter.key,
                        ...(filter.param === "categoryGroup" ? {} : { condition: filter.key }),
                        page: 1,
                      })
                    }
                    className={`h-9 rounded-full px-4 text-xs font-black ${
                      isActive
                        ? "bg-[#2454ef] text-white"
                        : "border border-[#e6ebf3] bg-white text-slate-500"
                    }`}
                  >
                    <LocalizedText>{filter.label}</LocalizedText>
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-[350px] animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          ) : listings.length ? (
            <>
              <RotatingListingBanner
                ads={listingBannerAds}
                activeIndex={activeTopListingAdIndex}
                className="mt-6"
              />
              <DealerListingsGrid
                listings={listings}
                smallAds={smallAds}
                bannerAds={listingBannerAds}
                currency={selectedCurrency}
                seller={seller}
                viewMode={viewMode}
              />
            </>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <UserRound size={34} className="mx-auto text-slate-300" />
              <h3 className="mt-4 text-lg font-black text-slate-950"><LocalizedText>{"No listings found"}</LocalizedText></h3>
              <p className="mt-2 text-sm font-semibold text-slate-500"><LocalizedText>{"Try clearing filters or searching another keyword."}</LocalizedText></p>
            </div>
          )}

          {pagination.totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => updateQuery({ page: Math.max(1, query.page - 1) })}
                className="h-10 rounded-xl border border-[#e6ebf3] bg-white px-4 text-sm font-black text-slate-600 disabled:opacity-40"
              ><LocalizedText>{"Previous"}</LocalizedText></button>
              <span className="text-sm font-bold text-slate-500"><LocalizedText>{"Page "}</LocalizedText>{pagination.page}<LocalizedText>{" of "}</LocalizedText>{pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => updateQuery({ page: query.page + 1 })}
                className="h-10 rounded-xl border border-[#e6ebf3] bg-white px-4 text-sm font-black text-slate-600 disabled:opacity-40"
              ><LocalizedText>{"Next"}</LocalizedText></button>
            </div>
          ) : null}
        </section>
      </main>

      {isAuthenticated && isEnquiryOpen ? (
        <SellerEnquiryModal
          error={enquiryError}
          form={enquiryForm}
          isSubmitting={isSubmittingEnquiry}
          onChange={updateEnquiryField}
          onClose={() => setIsEnquiryOpen(false)}
          onSubmit={submitSellerEnquiry}
          seller={seller}
          success={enquirySuccess}
        />
      ) : null}
    </div>
  );
};

export default SellerProfilePage;
