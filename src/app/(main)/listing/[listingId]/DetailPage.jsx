"use client";
import LocalizedText from "@/components/i18n/LocalizedText";


/* eslint-disable @next/next/no-img-element */
import {
  AlertOctagon,
  AlertTriangle,
  AlignJustify,
  Armchair,
  BadgeCheck,
  BarChart2,
  Baby,
  CalendarDays,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  CloudFog,
  Disc,
  DoorOpen,
  Download,
  Eye,
  EyeOff,
  Flag,
  Fuel,
  Gauge,
  Heart,
  Layers,
  Lightbulb,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Minus,
  Mountain,
  Navigation,
  PackageOpen,
  Phone,
  PlayCircle,
  Radar,
  Radio,
  RefreshCw,
  Rocket,
  Scale,
  Settings2,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Signpost,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Square,
  Star,
  Sun,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Volume2,
  Wind,
  Wrench,
  X,
  Zap,
  ZoomIn,
} from "lucide-react";
import Link from "@/components/common/CountryLink";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import SellerPhoneLink from "@/components/common/SellerPhoneLink";
import ListingResponsiveImage from "@/components/common/ListingResponsiveImage";
import CountryCodeSelect from "@/components/common/CountryCodeSelect";
import CountryFlag from "@/components/common/CountryFlag";
import ShareModal from "@/components/common/ShareModal";
import MarketplaceCard from "@/components/cards/MarketplaceCard";
import BecomeDealerBanner from "@/components/sections/BecomeDealerBanner";
import {
  SERVICE_COUNTRIES,
  formatServicePrice,
  getDefaultCityForCountry,
  getServiceCountryCurrency,
  getServiceCountryCurrencyByName,
  getServiceCountryCode,
  getServicePriceParts,
} from "@/constants/serviceLocations";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import { useToast } from "@/context/ToastContext";
import {
  AD_CATEGORIES,
  ListingBannerAd,
} from "@/modules/advertisement/components/PublicAdPlacements";
import {
  ADVERTISEMENT_FALLBACK_GROUPS,
  getAdvertisementFallbackAds,
} from "@/modules/advertisement/advertisementFallbacks";
import { getPublicAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import { createListingLeadApi } from "@/modules/leads/api/leadsApi";
import SaveVehicleButton from "@/modules/savedVehicles/components/SaveVehicleButton";
import {
  addCompareItem,
  COMPARE_CHANGED_EVENT,
  getCompareItems,
} from "@/modules/compare/compareStorage";
import { searchListingsApi } from "@/modules/search/searchApi";
import { getBrandName, getModelName, getCategoryKey, getSearchCategoryKey, getTitle } from "@/modules/vehicleListing/listingIdentity";
import { buildCategorySearchHref } from "@/modules/search/search.config";
import {
  getPublicListingByIdApi,
  getPublicListingMapApi,
  reportPublicListingApi,
} from "@/modules/vehicleListing/api/vehicleListingApi";
import { getListingMapEmbedUrl, getSavedGoogleMapsUrl } from "@/modules/vehicleListing/utils/listingMap";
import { carFormConfig } from "@/modules/vehicleListing/config/categoryForms/carForm.config";
import { buggyFormConfig } from "@/modules/vehicleListing/config/categoryForms/buggyForm.config";
import { caravanFormConfig } from "@/modules/vehicleListing/config/categoryForms/caravanForm.config";
import { commercialFormConfig } from "@/modules/vehicleListing/config/categoryForms/commercialForm.config";
import { heavyEquipmentFormConfig } from "@/modules/vehicleListing/config/categoryForms/heavyEquipmentForm.config";
import { motorbikeFormConfig } from "@/modules/vehicleListing/config/categoryForms/motorbikeForm.config";
import { specialNumberFormConfig } from "@/modules/vehicleListing/config/categoryForms/specialNumberForm.config";
import { getOptionDisplayLabel } from "@/modules/vehicleListing/config/listingAttributeConfig";
import { useListingAttributeConfig } from "@/modules/vehicleListing/hooks/useListingAttributeConfig";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import { buildListingPath, buildSellerPath } from "@/utils/seoSlug";

const categoryConfigs = {
  CAR: carFormConfig,
  BUGGY: buggyFormConfig,
  CARAVAN: caravanFormConfig,
  COMMERCIAL: commercialFormConfig,
  HEAVY_EQUIPMENT: heavyEquipmentFormConfig,
  MOTORBIKE: motorbikeFormConfig,
  SPECIAL_NUMBER: specialNumberFormConfig,
};
const ENQUIRY_MESSAGE_LIMIT = 500;
const REPORT_MESSAGE_LIMIT = 500;

// Not every category config defines every field (featureGroups, specsFields,
// vehicleInfoFields, detailDisplayFields). Normalize so downstream .map()/.filter()
// calls never hit `undefined` and crash the page.
const normalizeConfig = (rawConfig = {}) => ({
  ...rawConfig,
  vehicleInfoFields: rawConfig.vehicleInfoFields || [],
  specsFields: rawConfig.specsFields || [],
  featureGroups: rawConfig.featureGroups || [],
  detailDisplayFields: rawConfig.detailDisplayFields || null,
});

const vehicleFallbacks = [
  "/images/car1.png",
  "/images/car2.png",
  "/images/car3.png",
  "/images/car4.png",
  "/images/car5.png",
  "/images/car6.png",
];

const equipmentFallbacks = [
  "/images/img1.png",
  "/images/img2.png",
  "/images/img3.png",
  "/images/img4.png",
  "/images/img5.png",
  "/images/img6.png",
];

const ownershipFields = [
  { path: "vehicleInfo.vinNumber", label: "VIN / Chassis" },
  { path: "vehicleInfo.registrationCountry", label: "Registration Country" },
  { path: "specs.registrationNumber", label: "Registration Number" },
  {
    path: "vehicleInfo.registrationExpiry",
    label: "Registration Expiry",
    format: "date",
  },
  { path: "specs.registrationCountry", label: "Registration Country" },
  {
    path: "specs.registrationExpiry",
    label: "Registration Expiry",
    format: "date",
  },
  { path: "specs.countryOfOrigin", label: "Country of Origin" },
  { path: "specs.registration", label: "Registration" },
  { path: "listingType", label: "Listing Status" },
  { path: "pricing.price", label: "Price" },
  { path: "specs.previousOwners", label: "Previous Owners" },
  { path: "specs.numberOfOwners", label: "Number of Owners" },
  { path: "specs.serviceHistory", label: "Service History" },
  { path: "specs.accidentHistory", label: "Accident History" },
  { path: "specs.warranty", label: "Warranty" },
  { path: "specs.numberOfKeys", label: "Number of Keys" },
  { path: "specs.isGccSpecs", label: "GCC Specifications", format: "boolean" },
  { path: "specs.isImported", label: "Imported Vehicle", format: "boolean" },
  { path: "specs.originalPaintCondition", label: "Original Paint" },
  { path: "specs.insuranceValid", label: "Insurance Covered", format: "boolean" },
  { path: "specs.insuranceIncluded", label: "Insurance Covered", format: "boolean" },
];

const toTitleCase = (value = "") =>
  String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getValue = (object, path) =>
  path.split(".").reduce((value, key) => value?.[key], object);

const isPresent = (value) =>
  value !== undefined && value !== null && value !== "" && value !== false;

const isElectricFuel = (value) =>
  String(value || "").trim().toLowerCase() === "electric";

const isElectricListing = (listing) =>
  isElectricFuel(listing?.vehicleInfo?.fuelType || listing?.specs?.fuelType);

const ELECTRIC_DEPENDENT_FIELDS = new Set(["engineCapacity", "numberOfCylinders"]);

const formatNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("en-US") : "";
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatValue = (value, field = {}) => {
  if (!isPresent(value)) return "";
  if (field.type === "colorSwatch") {
    const label = getOptionDisplayLabel(field.swatches, value);
    if (label && label !== String(value)) return label;
    const text = String(value);
    if (text.startsWith("#")) return text;
    return text
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  if (field.format === "date" || field.type === "date")
    return formatDate(value);
  if (
    field.format === "boolean" ||
    field.type === "toggleSwitch" ||
    field.type === "yesNoSelect"
  ) {
    return value ? "Yes" : "No";
  }
  if (typeof value === "object" && value?.name) return value.name;
  if (field.options || field.swatches) {
    return getOptionDisplayLabel(field.options || field.swatches, value);
  }
  if (field.prefix && Number.isFinite(Number(value))) {
    return `${field.prefix}${Number(value).toLocaleString("en-US")}`;
  }
  return String(value);
};

const formatPrice = (listing, currency = "BHD") =>
  formatServicePrice(listing?.pricing?.price, {
    currency: listing?.pricing?.currency || currency,
    countryName: listing?.location?.country,
    listingType: listing?.listingType,
    rentalPrices: listing?.pricing?.rentalPrices,
  });

  const PriceBlock = ({ listing, currency }) => {
      const { language, st } = useLanguage();
    const { primary, secondary } = getServicePriceParts(listing?.pricing?.price, {
      language,
      currency: listing?.pricing?.currency || currency,
      listingType: listing?.listingType,
      rentalPrices: listing?.pricing?.rentalPrices,
      fallback: st("Price on request"),
      emptyFallback: st("Price on request"),
    });
  
    return (
      <div className="min-w-0">
        <p className="break-words text-[20px] font-bold text-[#202124] sm:text-[18px]">
          {primary}
        </p>
        {secondary.length > 0 && (
          <p className="truncate text-[14px] font-medium text-[#5f6368]">
            {secondary.join(" · ")}
          </p>
        )}
      </div>
    );
  };

const getListedDaysAgo = (listing) => {
  const startDate = listing?.publishedAt || listing?.createdAt;
  if (!startDate) return "recently";
  const days = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
    ),
  );
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
};

const getAllMediaItems = (listing) => {
  const media = listing?.media || {};
  const categoryKey = getCategoryKey(listing);
  const imageLabel = categoryKey === "SPECIAL_NUMBER" ? "Plate Image" : "Vehicle Image";
  const videoLabel = categoryKey === "SPECIAL_NUMBER" ? "Video" : "Vehicle Video";
  const uploaded = [
    media.featuredImage?.url
      ? { ...media.featuredImage, type: "image", label: "Featured Image" }
      : null,
    ...(media.images || []).map((image) =>
      image?.url ? { ...image, type: "image", label: imageLabel } : null
    ),
    ...(media.secondaryImages || []).map((image) =>
      image?.url ? { ...image, type: "image", label: imageLabel } : null
    ),
    media.video?.url
      ? { type: "video", url: media.video.url, label: videoLabel }
      : null,
  ].filter(Boolean);
  const fallbacks =
    categoryKey === "HEAVY_EQUIPMENT"
      ? equipmentFallbacks
      : vehicleFallbacks;

  return uploaded.length
    ? uploaded
    : fallbacks.map((url) => ({ type: "image", url, label: imageLabel }));
};

const getFieldItems = (listing, fields = [], sourceKey = "vehicleInfo") =>
  (fields || [])
    .map((field) => {
      const rawValue =
        field.name === "brand"
          ? getBrandName(listing)
          : field.name === "catalogModel"
            ? getModelName(listing)
            : listing?.[sourceKey]?.[field.name];
      const value = formatValue(rawValue, field);

      return value ? { label: field.label, value } : null;
    })
    .filter(Boolean);

const getBasicFields = (config) => {
  const priority = [
    "brand",
    "catalogModel",
    "variantTrim",
    "manufacturingYear",
    "vehicleType",
    "equipmentType",
    "bikeCategory",
    "bikeType",
  ];

  return (config.vehicleInfoFields || []).filter((field) =>
    priority.includes(field.name),
  );
};

const getBasicItems = (listing, config, currency) => {
  const categoryKey = getCategoryKey(listing);
  const info = listing?.vehicleInfo || {};
  const pricing = listing?.pricing || {};

  if (categoryKey === "SPECIAL_NUMBER") {
    return [
      { label: "Listing Title", value: getTitle(listing) },
      { label: "Price", value: formatPrice(listing, currency) },
      { label: "Negotiable", value: pricing.isNegotiable ? "Yes" : "No" },
    ].filter((item) => isPresent(item.value));
  }

  return getFieldItems(listing, getBasicFields(config));
};

const getFieldDefByName = (config, name, source) => {
  const list =
    source === "specs" ? config.specsFields : config.vehicleInfoFields;
  return (list || []).find((field) => field.name === name);
};

const getPrimaryDetailItems = (listing, config) => {
  const categoryKey = getCategoryKey(listing);
  const info = listing?.vehicleInfo || {};

  if (categoryKey === "SPECIAL_NUMBER") {
    return [
      { label: "Registration Country", value: info.registrationCountry },
      { label: "Plate Number", value: info.plateNumber },
      { label: "Plate Type", value: info.plateType },
      { label: "Plate Category", value: info.plateCategory },
      { label: "Plate Prefix / Code", value: info.platePrefix },
      { label: "Number Pattern", value: info.numberPattern },
      { label: "Number of Digits", value: info.numberOfDigits },
    ].filter((item) => isPresent(item.value));
  }

  if (config.detailDisplayFields) {
    return config.detailDisplayFields
      .map(({ name, source }) => {
        if (isElectricListing(listing) && ELECTRIC_DEPENDENT_FIELDS.has(name)) return null;
        const fieldDef = getFieldDefByName(config, name, source);
        if (!fieldDef) return null;
        const rawValue = listing?.[source]?.[name];
        const value = formatValue(rawValue, fieldDef);
        return value ? { label: fieldDef.label, value } : null;
      })
      .filter(Boolean);
  }

  const specsFields = isElectricListing(listing)
    ? config.specsFields.filter((field) => !ELECTRIC_DEPENDENT_FIELDS.has(field.name))
    : config.specsFields;

  return getFieldItems(listing, specsFields, "specs");
};

const getPrimarySectionTitle = (categoryKey, config) => {
  if (categoryKey === "SPECIAL_NUMBER") return "Number Information";
  if (categoryKey === "BUGGY") return "Buggy Specifications";
  if (categoryKey === "CARAVAN") return "Caravan Specifications";
  return config.engineSectionTitle || `${config.label} Specifications`;
};

const shouldShowOwnershipSection = (categoryKey, items) =>
  categoryKey !== "SPECIAL_NUMBER" && items.length > 0;

const getQuickFacts = (listing, config) => {
  const info = listing?.vehicleInfo || {};
  const specs = listing?.specs || {};
  const categoryKey = getCategoryKey(listing);

  if (categoryKey === "SPECIAL_NUMBER") {
    return [
      { icon: BadgeCheck, label: "Plate Number", value: info.plateNumber },
      { icon: ShieldCheck, label: "Plate Type", value: info.plateType },
      { icon: Star, label: "Plate Category", value: info.plateCategory },
      { icon: Wrench, label: "Pattern", value: info.numberPattern },
      { icon: Gauge, label: "Digits", value: info.numberOfDigits },
      { icon: MapPin, label: "Country", value: info.registrationCountry },
    ].filter((item) => isPresent(item.value));
  }

  if (categoryKey === "BUGGY") {
    return [
      { icon: CalendarDays, label: "Model Year", value: info.manufacturingYear },
      {
        icon: Gauge,
        label: "Odometer",
        value: info.mileage ? `${formatNumber(info.mileage)} km` : "",
      },
    {
      icon: Wrench,
      label: "Engine Capacity",
      value: isElectricListing(listing)
        ? ""
        : specs.engineCapacity
          ? `${specs.engineCapacity} cc`
          : info.engineCapacity,
    },
      {
        icon: Fuel,
        label: "Fuel Type",
        value: info.fuelType || specs.fuelType,
      },
      {
        icon: SlidersHorizontal,
        label: "Transmission",
        value: info.transmission || specs.transmission,
      },
      { icon: ShieldCheck, label: "Drive Type", value: specs.driveType },
      {
        icon: Car,
        label: "Seating",
        value: specs.seatingCapacity || specs.seats,
      },
    ].filter((item) => isPresent(item.value));
  }

  if (categoryKey === "CARAVAN") {
    return [
      { icon: CalendarDays, label: "Model Year", value: info.manufacturingYear },
      {
        icon: Gauge,
        label: "Length",
        value: specs.length ? `${specs.length} m` : "",
      },
      { icon: Car, label: "Sleeping", value: specs.sleepingCapacity || specs.berths },
      { icon: Armchair, label: "Seating", value: specs.seatingCapacity },
      { icon: ShieldCheck, label: "Axles", value: specs.numberOfAxles || specs.axleType },
      {
        icon: Scale,
        label: "Gross Weight",
        value: specs.grossWeight ? `${formatNumber(specs.grossWeight)} kg` : "",
      },
      { icon: Wrench, label: "Type", value: info.caravanTypeOther || info.bodyType },
      { icon: BadgeCheck, label: "Condition", value: listing?.condition },
    ].filter((item) => isPresent(item.value));
  }

  const mileageOrHours =
    categoryKey === "HEAVY_EQUIPMENT"
      ? info.operatingHours
        ? `${formatNumber(info.operatingHours)} hrs`
        : specs.operatingWeight
          ? `${formatNumber(specs.operatingWeight)} kg`
          : ""
      : info.mileage
        ? `${formatNumber(info.mileage)} km`
        : "";

  return [
    { icon: CalendarDays, label: "Model Year", value: info.manufacturingYear },
    {
      icon: Gauge,
      label: categoryKey === "HEAVY_EQUIPMENT" ? "Usage" : "Mileage",
      value: mileageOrHours,
    },
    { icon: Fuel, label: "Fuel Type", value: info.fuelType || specs.fuelType },
    {
      icon: SlidersHorizontal,
      label: "Transmission",
      value: info.transmission || specs.transmission,
    },
    {
      icon: Wrench,
      label: categoryKey === "HEAVY_EQUIPMENT" ? "Power" : "Engine",
      value:
        specs.enginePower ||
        (specs.enginePowerHp ? `${specs.enginePowerHp} HP` : "") ||
        (specs.horsepower ? `${specs.horsepower} HP` : "") ||
        (isElectricListing(listing) ? "" : info.engineCapacity || specs.engineCapacity),
    },
    {
      icon: ShieldCheck,
      label: config?.label || "Category",
      value:
        info.bodyType ||
        info.vehicleType ||
        info.equipmentType ||
        info.bikeCategory ||
        listing?.category?.name,
    },
  ].filter((item) => isPresent(item.value));
};

const getRelatedSectionCopy = (categoryKey, config) => {
  if (categoryKey === "SPECIAL_NUMBER") {
    return {
      title: "Recommended Special Numbers",
      subtitle:
        "Premium number plates from verified sellers. New listings added daily.",
      dealerTitle: "Featured Dealers",
      dealerSubtitle: "Premium special-number sellers across the Gulf.",
    };
  }

  if (categoryKey === "BUGGY") {
    return {
      title: "Recommended Caravans",
      subtitle:
        "Premium caravans from verified dealers. New listings added daily.",
      dealerTitle: "Featured Dealers",
      dealerSubtitle:
        "Premium buggy dealers across the Gulf. Trusted, verified, and ready to ride.",
    };
  }

  if (categoryKey === "CARAVAN") {
    return {
      title: "Recommended Caravans",
      subtitle:
        "Premium caravans from verified dealers. New listings added daily.",
      dealerTitle: "Featured Dealers",
      dealerSubtitle:
        "Trusted heavy equipment dealers with verified inventory across the Gulf.",
    };
  }

  return {
    title:
      categoryKey === "HEAVY_EQUIPMENT"
        ? "Recommended Equipment"
        : categoryKey === "MOTORBIKE"
          ? "Recommended Motorcycles"
          : "Recommended Vehicles",
    subtitle: `More ${config.label.toLowerCase()} listings from verified sellers.`,
    dealerTitle: "Featured Dealers",
    dealerSubtitle: "Verified sellers and active inventory across the Gulf.",
  };
};

const getCityOptions = () =>
  SERVICE_COUNTRIES.flatMap((country) =>
    country.cities.map((city) => ({
      country,
      city,
      key: `${country.iso2}-${city.name}`,
      label: `${city.name}, ${country.name}`,
    })),
  );

const findCityOption = (countryIso, cityName) => {
  if (!countryIso || !cityName) return null;
  return getCityOptions().find(
    (option) =>
      option.country.iso2 === countryIso && option.city.name === cityName,
  );
};

const getInitialEnquiryForm = (user, selectedLocation) => {
  const fallbackCountry =
    SERVICE_COUNTRIES.find((country) => country.iso2 === "AE") ||
    SERVICE_COUNTRIES[0];
  const accountOption = findCityOption(
    user?.currentCountryIso,
    user?.currentCity,
  );
  const selectedOption = findCityOption(
    selectedLocation?.country?.iso2,
    selectedLocation?.city?.name,
  );
  const defaultCountry =
    selectedOption?.country || accountOption?.country || fallbackCountry;
  const defaultCity =
    selectedOption?.city ||
    accountOption?.city ||
    getDefaultCityForCountry(defaultCountry);

  return {
    name: user?.fullName || "",
    email: user?.email || "",
    countryIso: defaultCountry.iso2,
    countryCode: getServiceCountryCode(defaultCountry.iso2),
    city: defaultCity?.name || "",
    phone: user?.phone || "",
    message: "Is it available?",
  };
};

const mapListingToCard = (item, currency) => ({
  image: item.image || item.media?.featuredImage?.url || "/images/car1.png",
  title: getListingCardTitle(item),
  price: formatServicePrice(item.price ?? item.pricing?.price, {
    currency,
    listingType: item.listingType,
    rentalPrices: item.rentalPrices || item.pricing?.rentalPrices,
  }),
  priceDetails: {
    value: item.price ?? item.pricing?.price,
    currency,
    listingType: item.listingType,
    rentalPrices: item.rentalPrices || item.pricing?.rentalPrices,
    isNegotiable: item.isNegotiable ?? item.pricing?.isNegotiable,
  },
  isNegotiable: item.isNegotiable ?? item.pricing?.isNegotiable,
  meta: item.meta || getListingCardMeta(item),
  location: item.location,
  seller:
    item.seller ||
    item.dealer ||
    item.vehicleInfo?.sellerName ||
    item.owner?.fullName,
  sellerHref: item.sellerPath || item.sellerCanonicalPath || "",
  sellerId: item.sellerId || item.owner?._id,
  sellerType: item.sellerType,
  sellerVerified:
    item.sellerVerified ||
    item.sellerType === "dealer" ||
    Boolean(item.owner?.dealerProfile?.dealer || item.owner?.publicDealerId),
  views: item.views || item.viewCount,
  publishedAt: item.publishedAt,
  listingId: item.id || item._id,
  isSaved: item.isSaved,
  href: item.canonicalPath || buildListingPath(item) || `/listing/${item.id || item._id}`,
});

const Section = ({ children, title }) => (
  <section className="rounded-lg border border-[#e4eaf2] bg-white p-3 shadow-[0_6px_18px_rgba(15,23,42,0.035)] sm:p-4">
    <h2 className="text-[18px] font-black text-[#1f2937]">{title}</h2>
    <div className="mt-4">{children}</div>
  </section>
);

const DetailGrid = ({ items }) => {
  const visibleItems = (items || []).filter((item) => isPresent(item.value));

  if (!visibleItems.length) {
    return (
      <p className="text-sm font-semibold text-slate-400"><LocalizedText>{"Details not added."}</LocalizedText></p>
    );
  }

  return (
    <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {visibleItems.map((item) => (
        <div
          key={`${item.label}-${item.value}`}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-start gap-3 border-b border-[#f1f4f8] pb-2 last:border-b-0 sm:items-center sm:gap-4"
        >
          <span className="text-[11px] font-semibold text-[#7d8797]">
            <LocalizedText>{item.label}</LocalizedText>
          </span>
          <span className="max-w-[220px] break-words text-right text-[11px] font-black text-[#243044] sm:truncate lg:max-xl:max-w-none lg:max-xl:overflow-visible lg:max-xl:whitespace-normal lg:max-xl:text-clip">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const FeaturePills = ({ items = [], mode = "check", options = [] }) => {
  if (!items.length) {
    return (
      <p className="text-sm font-semibold text-slate-400"><LocalizedText>{"No features added."}</LocalizedText></p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const FeatureIcon = mode === "detailed" ? getFeatureIcon(item) : Check;
        const label = getOptionDisplayLabel(options, item) || item;
        return (
          <span
            key={item}
            className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#dfe6ef] !bg-gray-50 px-3.5 py-2 text-[12px] font-bold text-[#354052]"
          >
            <FeatureIcon size={14} className="text-[#354052]" />
            {label}
          </span>
        );
      })}
    </div>
  );
};

const SpecChip = ({ icon: Icon, label, value }) => (
  <div className="rounded-lg border border-[#e7edf5] bg-white p-3">
    <div className="flex items-center gap-2 text-[#2454ef]">
      <Icon size={15} />
      <span className="text-[10px] font-black uppercase text-[#9aa6b7]">
        {label}
      </span>
    </div>
    <p className="mt-1 truncate text-[12px] font-black text-[#273247]">
      {value || "-"}
    </p>
  </div>
);

const featureIconMap = {
  // Comfort
  sunroof: Sun,
  "panoramic sunroof": Sun,
  "panoramic moonroof": Sun,
  "heated front seats": Thermometer,
  "ventilated seats": Wind,
  "power seats": Armchair,
  "leather seats": Armchair,
  "rear ac vents": Snowflake,
  "rear air conditioner": Snowflake,
  "multi-zone climate control": Thermometer,
  "multi zone climate control": Thermometer,
  "auto-dimming mirror": EyeOff,
  "auto dimming mirror": EyeOff,
  "power trunk": PackageOpen,
  "power tailgate": PackageOpen,
  "heated steering wheel": Thermometer,
  "wireless charging": Zap,
  "head up display": MessageSquare,
  refrigerator: Snowflake,
  "push button": Zap,
  "push button start": Zap,
  "power door": DoorOpen,
  "power window": Square,

  // Safety
  abs: ShieldCheck,
  airbags: ShieldAlert,
  "electronic stability control": Shield,
  "electronic brake distribution": Disc,
  "traction control": Shield,
  "hill start assist": TrendingUp,
  "hill descent control": TrendingDown,
  "rear parking sensors": Radar,
  "front parking sensors": Radar,
  "360 camera": Camera,
  "reverse camera": Camera,
  "blind spot monitoring": Eye,
  "blind spot monitor": Eye,
  "lane departure warning": AlertTriangle,
  "lane departure alert": AlertTriangle,
  "lane keeping assist": Navigation,
  "forward collision warning": AlertOctagon,
  "pre-collision system": ShieldAlert,
  "pre collision system": ShieldAlert,
  "automatic emergency braking": AlertOctagon,
  "emergency brake assist": AlertOctagon,
  "adaptive cruise control": Gauge,
  "traffic sign recognition": Signpost,
  "driver attention monitor": Eye,
  "rear cross traffic alert": AlertTriangle,
  tpms: Gauge,
  isofix: Baby,

  // Exterior
  "alloy wheels": CircleDot,
  '20" alloy wheels': CircleDot,
  "led headlights": Lightbulb,
  "led headlamps": Lightbulb,
  "led daytime running lights": Lightbulb,
  "fog lights": CloudFog,
  "automatic headlights": Lightbulb,
  "power folding mirrors": RefreshCw,
  "roof rails": Minus,
  "rear spoiler": Wind,
  "tinted windows": Square,
  "tow hitch": Link2,
  "side steps": AlignJustify,
  "running boards": AlignJustify,
  "bash plates": Shield,
  "front bull bar": Shield,
  "chrome package": Sparkles,
  "carbon fibre trim": Layers,
  "shark fin antenna": Radio,

  // Performance
  "turbocharged engine": Gauge,
  "all wheel drive": Car,
  "4wd system": Car,
  "drive mode selector": Settings2,
  "air suspension": Wind,
  "paddle shifters": SlidersHorizontal,
  "crawl control": Mountain,
  "multi-terrain select": Mountain,
  "multi terrain select": Mountain,
  "active height control": TrendingUp,
  "kinetic dynamic suspension": Wind,
  "launch control": Rocket,
  "sport mode": Zap,
  "adaptive suspension": Wind,
  "active exhaust": Volume2,
  "limited slip differential": Settings2,
};

const getFeatureIcon = (featureKey = "") => {
  const normalized = String(featureKey).toLowerCase().trim();
  return featureIconMap[normalized] || Check;
};

const WhatsAppIcon = ({ size = 12 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.55-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.24-.64.8-.78.97-.14.17-.29.19-.53.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.24-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.36-.77-1.86-.2-.49-.41-.42-.56-.43-.14 0-.31-.01-.47-.01-.16 0-.43.06-.66.31-.22.24-.87.85-.87 2.08s.89 2.42 1.02 2.59c.12.16 1.75 2.68 4.25 3.75.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.2-.58.2-1.08.14-1.18-.05-.11-.22-.17-.47-.29z" />
  </svg>
);

const getListingSellerName = (listing, fallback = "Verified seller") => {
  const owner = listing?.owner || {};
  const vehicleInfo = listing?.vehicleInfo || {};

  if (listing?.createdByAdmin) return "GulfInCart";

  if (listing?.sellerType === "dealer" || owner?.dealerProfile?.dealer || owner?.publicDealerId) {
    return (
      owner?.dealerProfile?.businessName ||
      vehicleInfo.companyName ||
      vehicleInfo.sellerName ||
      owner?.fullName ||
      fallback
    );
  }

  return vehicleInfo.sellerName || owner?.fullName || fallback;
};

const isDealerProfileListing = (listing) => {
  const owner = listing?.owner || {};

  return (
    listing?.createdByAdmin ||
    listing?.sellerType === "admin" ||
    listing?.sellerType === "dealer" ||
    Boolean(owner?.dealerProfile?.dealer || owner?.publicDealerId)
  );
};

const getListingSellerHref = (listing, sellerName) => {
  if (!isDealerProfileListing(listing)) return "";

  if (listing?.createdByAdmin || listing?.sellerType === "admin") {
    return "/seller/gulfincart";
  }

  const ownerId = listing?.owner?._id;

  return ownerId
    ? buildSellerPath({
        id: ownerId,
        name: sellerName,
        country: listing?.location?.country,
      })
    : "";
};

const ContactSidebar = ({
  currency,
  listing,
  onCompare,
  onDownload,
  onOpenEnquiry,
  onReport,
  onShare,
}) => {
  const { st } = useLanguage();
  const owner = listing?.owner || {};
  const sellerName = getListingSellerName(listing, st("Verified seller"));
  const { isAuthenticated } = useAuth();
  const phone = listing?.vehicleInfo?.mobileNumber || owner?.phone || "";
  const whatsapp = listing?.vehicleInfo?.whatsappNumber || phone;
  const email = owner?.email || "";
  const sellerHref = getListingSellerHref(listing, sellerName);
  const isNegotiable = Boolean(listing?.pricing?.isNegotiable);

  return (
    <aside className="space-y-3 lg:sticky lg:top-[88px]">
      <div className="rounded-lg border border-[#e4eaf2] bg-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
        {isNegotiable && (
          <span className="inline-flex rounded-full bg-[#f3f4f6] px-4 py-2 text-[13px] font-black text-[#9a3412]">
            {st("Price Negotiable")}
          </span>
        )}
        <h1 className="mt-4 break-words text-[20px] font-black leading-6 text-[#182235]">
          {getTitle(listing)}
        </h1>
        <p className="mt-2 flex items-start gap-1 text-[12px] font-bold text-[#2454ef]">
          <MapPin size={13} />
          {[
            listing?.location?.city,
            listing?.location?.governorate,
            listing?.location?.country,
          ]
            .filter(Boolean)
            .join(", ") || st("Location available on request")}
        </p>
        {/* <p className="mt-5 break-words text-[25px] font-black leading-tight text-[#111827] sm:text-[27px]">
          {formatPrice(listing, currency)}
        </p> */}
        <PriceBlock listing={listing} currency={currency} />
        <p className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-[#8a96a8]">
          {st("Listing Purpose")}:
          <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-black text-[#2454ef]">
            {st(listing?.listingType === "RENT" ? "For Rent" : "For Sale")}
          </span>
        </p>

        <div className="mt-5">
          <p className="mb-2 text-[10px] font-black uppercase text-[#98a4b5]">
            {st("Contact Seller")}
          </p>
          <button
            type="button"
            onClick={onOpenEnquiry}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2454ef] text-[12px] font-black text-white"
          >
            <MessageSquare size={15} />
            {st(isAuthenticated ? "Send Inquiry" : "Sign in to Enquire")}
          </button>
        </div>

      <div className="mt-3 gap-2">
  <SellerPhoneLink
    number={phone}
    className="flex min-h-12 min-w-0 mb-2 items-center justify-center gap-1.5 rounded-lg border border-[#e4eaf2] px-2 py-2 text-[11px] font-bold text-[#3f4b5f] hover:bg-blue-50"
  />
  <SellerPhoneLink
    number={whatsapp}
    whatsapp
    icon={<WhatsAppIcon size={24} />}
    className="flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-green-200 bg-green-50/50 px-2 py-2 text-[10px] font-bold text-green-700 hover:bg-green-50"
  />

  {email || !isAuthenticated ? (
    <SellerPhoneLink
      number={email}
      email
      className="mt-2 flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-[#e4eaf2] px-2 text-[10px] font-bold text-[#3f4b5f] hover:bg-blue-50"
    />
  ) : null}
</div>

        <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#e9eef6] bg-[#f8fafc] px-3 py-2 text-[10px] font-semibold text-[#8a96a8]">
          <Shield size={14} className="shrink-0" />
          {st("Your details are protected by GulfInCart.")}
        </div>
      </div>

      <div className="rounded-lg border border-[#e4eaf2] bg-white px-4 py-3 shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-[#8a96a8]">
          <Eye size={15} />
          {Number(listing?.viewCount || 0).toLocaleString()} {st("views")}
          <span className="text-[#e0e5ec]">|</span>
          <ChevronUp size={13} />
          {st("Listed")} {st(getListedDaysAgo(listing))}
        </div>
      </div>

      <div className="rounded-lg border border-[#e4eaf2] bg-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
        <div className="grid grid-cols-2 gap-2">
          <SaveVehicleButton
            listingId={listing?._id || listing?.id}
            initialSaved={listing?.isSaved}
            label={st("Save")}
            savedLabel={st("Saved")}
            className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#e4eaf2] text-[11px] font-bold text-[#526174]"
            iconSize={13}
          />
          <button
            onClick={onCompare}
            className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#e4eaf2] text-[11px] font-bold text-[#526174]"
          >
            <BarChart2 size={13} />
            {st("Compare")}
          </button>
          <button
            onClick={onShare}
            className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#e4eaf2] text-[11px] font-bold text-[#526174]"
          >
            <Share2 size={13} />
            {st("Share")}
          </button>
          <button
            onClick={onReport}
            className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#e4eaf2] text-[11px] font-bold text-[#526174]"
          >
            <Flag size={13} />
            {st("Report")}
          </button>
        </div>
        <button
          onClick={onDownload}
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#e4eaf2] text-[11px] font-black text-[#526174]"
        >
          <Download size={13} />
          {st("Download Brochure")}
        </button>
        {sellerHref ? (
          <Link
            href={sellerHref}
            className="mt-4 block text-center text-[11px] font-bold text-[#2454ef] hover:underline"
          >
            {sellerName}
          </Link>
        ) : (
          <p className="mt-4 text-center text-[11px] font-bold text-[#8a96a8]">
            {sellerName}
          </p>
        )}
      </div>
    </aside>
  );
};

const SkeletonBlock = ({ className = "" }) => (
  <div className={`gic-skeleton rounded-lg ${className}`} aria-hidden="true" />
);

const ListingDetailSkeleton = () => (
  <div className="min-h-screen bg-[#f5f7fb]">
    <div className="site-container py-5">
      <div className="mb-4 flex items-center gap-2">
        <SkeletonBlock className="h-3 w-12 rounded-full" />
        <SkeletonBlock className="h-3 w-4 rounded-full" />
        <SkeletonBlock className="h-3 w-28 rounded-full" />
        <SkeletonBlock className="h-3 w-4 rounded-full" />
        <SkeletonBlock className="h-3 w-40 rounded-full" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-6">
        <main className="space-y-4">
          <section className="overflow-hidden rounded-lg border border-[#e4eaf2] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.035)]">
            <SkeletonBlock className="aspect-[1.35] rounded-none sm:aspect-[1.9]" />
            <div className="flex gap-2 overflow-hidden p-3">
              {Array.from({ length: 6 }, (_, index) => (
                <SkeletonBlock key={index} className="h-16 w-24 shrink-0 rounded-md" />
              ))}
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="rounded-lg border border-[#e7edf5] bg-white p-3">
                <SkeletonBlock className="h-4 w-20 rounded-full" />
                <SkeletonBlock className="mt-2 h-4 w-24 rounded-full" />
              </div>
            ))}
          </div>

          {Array.from({ length: 3 }, (_, sectionIndex) => (
            <section
              key={sectionIndex}
              className="rounded-lg border border-[#e4eaf2] bg-white p-3 shadow-[0_6px_18px_rgba(15,23,42,0.035)] sm:p-4"
            >
              <SkeletonBlock className="h-5 w-44 rounded-full" />
              <div className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {Array.from({ length: 6 }, (_, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-4 border-b border-[#f1f4f8] pb-2 last:border-b-0"
                  >
                    <SkeletonBlock className="h-3 w-24 rounded-full" />
                    <SkeletonBlock className="h-3 w-28 rounded-full" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </main>

        <aside className="space-y-3 lg:sticky lg:top-[88px]">
          <div className="rounded-lg border border-[#e4eaf2] bg-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
            <SkeletonBlock className="h-8 w-36 rounded-full" />
            <SkeletonBlock className="mt-4 h-6 w-full" />
            <SkeletonBlock className="mt-2 h-4 w-48 rounded-full" />
            <SkeletonBlock className="mt-5 h-8 w-40" />
            <SkeletonBlock className="mt-5 h-10 w-full" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <SkeletonBlock className="h-9" />
              <SkeletonBlock className="h-9" />
            </div>
            <SkeletonBlock className="mt-3 h-12 w-full" />
          </div>

          <div className="rounded-lg border border-[#e4eaf2] bg-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.045)]">
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 4 }, (_, index) => (
                <SkeletonBlock key={index} className="h-9" />
              ))}
            </div>
            <SkeletonBlock className="mt-2 h-9 w-full" />
            <SkeletonBlock className="mx-auto mt-4 h-3 w-32 rounded-full" />
          </div>
        </aside>
      </div>
    </div>
  </div>
);

const EnquiryModal = ({
  error,
  form,
  isSubmitting,
  listing,
  onChange,
  onClose,
  onSubmit,
  success,
}) => {
  const { st } = useLanguage();
  const [citySearch, setCitySearch] = useState("");
  const [isCityOpen, setIsCityOpen] = useState(false);
  const sellerName = getListingSellerName(listing, st("Verified seller"));
  const cityOptions = useMemo(() => getCityOptions(), []);
  const selectedCityOption = findCityOption(form.countryIso, form.city);
  const filteredCityOptions = useMemo(() => {
    const normalizedSearch = citySearch.trim().toLowerCase();
    if (!normalizedSearch) return cityOptions;
    return cityOptions.filter((option) =>
      option.label.toLowerCase().includes(normalizedSearch),
    );
  }, [cityOptions, citySearch]);

  const handlePhoneCountryChange = (countryIso) => {
    const country = SERVICE_COUNTRIES.find((item) => item.iso2 === countryIso);
    if (!country) return;
    const hasCurrentCity = country.cities.some(
      (city) => city.name === form.city,
    );

    onChange("countryIso", country.iso2);
    onChange("countryCode", getServiceCountryCode(country.iso2));
    onChange(
      "city",
      hasCurrentCity
        ? form.city
        : getDefaultCityForCountry(country)?.name ||
            country.cities[0]?.name ||
            "",
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 px-4 py-2">
      <div className="relative w-full max-w-[420px] rounded-xl bg-white p-4 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg ring-1 ring-slate-200"
          aria-label={st("Close enquiry")}
        >
          <X size={16} />
        </button>

        {success ? (
          <div className="px-2 py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check size={30} />
            </span>
            <h2 className="mt-5 text-xl font-black text-[#1f2937]">
              {st("Enquiry Sent Successfully")}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="mt-8 flex h-11 w-full items-center justify-center rounded-lg bg-[#2454ef] text-[13px] font-black text-white"
            >
              {st("Explore more vehicles")}
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="rounded-xl border border-[#e8edf4] p-3 pr-10">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2454ef] text-white">
                  <Car size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-black text-[#1f2937]">
                    {sellerName}
                  </p>
                  <p className="text-[11px] font-semibold text-[#96a1b2]">
                    {st("Verified Seller")}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[9px] font-black uppercase text-[#2454ef]">
                  {st("Seller")}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {[
                {
                  label: "Full Name",
                  name: "name",
                  placeholder: "Mohammed Al-Rashid",
                },
                {
                  label: "Email Address",
                  name: "email",
                  placeholder: "you@example.com",
                  type: "email",
                },
              ].map((field) => (
                <label key={field.name} className="block">
                  <span className="text-[11px] font-black text-[#354052]">
                    {st(field.label)}
                  </span>
                  <input
                    type={field.type || "text"}
                    value={form[field.name]}
                    onChange={(event) =>
                      onChange(field.name, event.target.value)
                    }
                    placeholder={st(field.placeholder)}
                    className="mt-1 h-9 w-full rounded-lg border border-[#e4eaf2] px-3 text-[12px] font-semibold text-[#273247] outline-none focus:border-[#2454ef]"
                  />
                </label>
              ))}

              <label className="relative block">
                <span className="text-[11px] font-black text-[#354052]">
                  {st("City")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCitySearch("");
                    setIsCityOpen((previous) => !previous);
                  }}
                  className="mt-1 flex h-9 w-full items-center justify-between gap-3 rounded-lg border border-[#e4eaf2] px-3 text-left text-[12px] font-semibold text-[#273247]"
                >
                  <span className="truncate">
                    {selectedCityOption?.label || st("Select your city")}
                  </span>
                  <ChevronDown size={15} className="shrink-0 text-slate-400" />
                </button>

                {isCityOpen ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 p-2">
                      <input
                        type="search"
                        value={citySearch}
                        onChange={(event) => setCitySearch(event.target.value)}
                        placeholder={st("Search city")}
                        className="h-8 w-full rounded-md border border-slate-200 px-2 text-[12px] font-semibold outline-none focus:border-[#2454ef]"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto p-1">
                      {filteredCityOptions.map((option) => (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => {
                            onChange("countryIso", option.country.iso2);
                            onChange(
                              "countryCode",
                              getServiceCountryCode(option.country.iso2),
                            );
                            onChange("city", option.city.name);
                            setIsCityOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[12px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <CountryFlag
                            countryIso={option.country.iso2}
                            className="h-4 w-6 shrink-0"
                          />
                          <span className="truncate">{option.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </label>

              <label className="block">
                <span className="text-[11px] font-black text-[#354052]">
                  {st("Phone Number")}
                </span>
                <div className="mt-1 flex h-9 overflow-visible rounded-lg border border-[#e4eaf2] focus-within:border-[#2454ef]">
                  <CountryCodeSelect
                    countries={SERVICE_COUNTRIES}
                    value={form.countryIso}
                    onChange={handlePhoneCountryChange}
                    getCallingCode={getServiceCountryCode}
                    className="w-[104px] shrink-0 border-r border-[#e4eaf2] sm:w-[118px]"
                  />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(event) =>
                      onChange(
                        "phone",
                        event.target.value.replace(/[^\d]/g, ""),
                      )
                    }
                    placeholder="7767753497"
                    className="min-w-0 flex-1 px-3 text-[12px] font-semibold text-[#273247] outline-none"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-[11px] font-black text-[#354052]">
                  {st("Message")}
                </span>
                <textarea
                  value={form.message}
                  onChange={(event) =>
                    onChange("message", event.target.value.slice(0, ENQUIRY_MESSAGE_LIMIT))
                  }
                  maxLength={ENQUIRY_MESSAGE_LIMIT}
                  rows={3}
                  className="mt-1 w-full resize-none rounded-lg border border-[#e4eaf2] px-3 py-2 text-[12px] font-semibold text-[#273247] outline-none focus:border-[#2454ef]"
                />
                <span className={`mt-1 block text-right text-[11px] font-semibold ${
                  form.message.length >= ENQUIRY_MESSAGE_LIMIT ? "text-red-600" : "text-[#98a2b3]"
                }`}>
                  {form.message.length}/{ENQUIRY_MESSAGE_LIMIT} characters
                </span>
              </label>
            </div>

            {error ? (
              <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-600">
                {st(error)}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2454ef] text-[12px] font-black text-white disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : null}
              {st("Send Inquiry")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const reportReasons = [
  { label: "Inaccurate information", icon: AlignJustify },
  { label: "Misleading photos", icon: Eye },
  { label: "Fraudulent listing", icon: ShieldAlert },
  { label: "Already sold", icon: CircleDot },
  { label: "Wrong price", icon: BadgeCheck },
  { label: "Duplicate listing", icon: Layers },
  { label: "Other", icon: MessageSquare },
];

const ReportListingModal = ({
  error,
  isOpen,
  isSubmitting,
  message,
  onClose,
  onMessageChange,
  onReasonChange,
  onSubmit,
  reason,
  success,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 px-4 py-4">
      <section className="max-h-[88vh] w-full max-w-[400px] overflow-hidden rounded-2xl bg-white shadow-[0_24px_70px_rgba(15,23,42,0.26)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#eef2f7] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
              <Flag size={17} strokeWidth={2} />
            </span>
            <h2 className="truncate text-[17px] font-black leading-6 text-[#172033]"><LocalizedText>{"Report Listing"}</LocalizedText></h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#98a2b3] transition hover:bg-slate-50 hover:text-[#475467]"
            aria-label="Close report modal"
          >
            <X size={18} />
          </button>
        </div>

        {success ? (
          <div className="px-4 py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="mt-3 text-lg font-black text-[#172033]"><LocalizedText>{"Report submitted"}</LocalizedText></h3>
            <p className="mx-auto mt-1.5 max-w-sm text-[13px] font-semibold leading-5 text-[#7d8797]">
              Thank you. Our moderation team will review this listing and take
              the right action.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 h-9 rounded-lg bg-[#2454ef] px-6 text-[12px] font-black text-white"
            ><LocalizedText>{"Done"}</LocalizedText></button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="max-h-[calc(88vh-73px)] overflow-y-auto">
            <div className="px-5 py-5">
              <p className="text-[14px] font-medium leading-5 text-[#667797]">
                Select a reason for reporting this listing:
              </p>

              <div className="mt-5 grid gap-2">
              {reportReasons.map((item) => {
                const Icon = item.icon;
                const isSelected = reason === item.label;

                return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onReasonChange(item.label)}
                  className={`flex min-h-10 w-full items-center gap-2 rounded-xl border px-3 text-left text-[14px] font-bold transition ${
                    isSelected
                      ? "border-[#2454ef] bg-[#eef5ff] text-[#2454ef]"
                      : "border-transparent bg-white text-[#344054] hover:bg-[#f8fafc]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      isSelected ? "border-[#2454ef]" : "border-[#cbd5e1]"
                    }`}
                  >
                    {isSelected ? <span className="h-2 w-2 rounded-full bg-[#2454ef]" /> : null}
                  </span>
                  <Icon
                    size={14}
                    strokeWidth={1.9}
                    className={isSelected ? "text-[#2454ef]" : "text-[#98a2b3]"}
                  />
                  <span className="min-w-0 flex-1">{item.label}</span>
                </button>
                );
              })}
              </div>

              <label className="mt-6 block">
              <span className="text-[12px] font-black text-[#354052]">
                Additional details <span className="font-medium text-[#98a2b3]">(optional)</span>
              </span>
              <textarea
                value={message}
                onChange={(event) => onMessageChange(event.target.value.slice(0, REPORT_MESSAGE_LIMIT))}
                maxLength={REPORT_MESSAGE_LIMIT}
                rows={4}
                placeholder="Describe the issue in more detail..."
                className="mt-2 w-full resize-none rounded-xl border border-[#dfe6f1] px-3 py-3 text-[14px] font-medium text-[#273247] outline-none transition placeholder:text-[#98a2b3] focus:border-[#2454ef] focus:ring-2 focus:ring-blue-100"
              />
              <span className={`mt-1 block text-right text-[11px] font-semibold ${
                message.length >= REPORT_MESSAGE_LIMIT ? "text-red-600" : "text-[#98a2b3]"
              }`}>
                {message.length}/{REPORT_MESSAGE_LIMIT} characters
              </span>
              </label>

            {error ? (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-600">
                {error}
              </p>
            ) : null}

            </div>

            <div className="flex gap-3 border-t border-[#eef2f7] px-5 py-4">
              <button
                type="button"
                onClick={onClose}
                className="h-11 flex-1 rounded-xl border border-[#dfe6f1] text-[13px] font-black text-[#344054] transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !reason}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 text-[13px] font-black text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Flag size={14} />
                )}
                Submit Report
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

const ImageLightbox = ({
  activeIndex,
  mediaItems,
  isPlate,
  onClose,
  onNext,
  onPrevious,
  onSelect,
  title,
}) => {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onPrevious();
      if (event.key === "ArrowRight") onNext();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onNext, onPrevious]);

  if (!mediaItems.length) return null;

  const activeMedia = mediaItems[activeIndex] || mediaItems[0];

  return (
    <div className="fixed inset-0 z-[80] bg-[#05070c] text-white">
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-black">{title}</p>
          <p className="text-[11px] font-semibold text-white/55">
            {activeIndex + 1} / {mediaItems.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
          aria-label="Close image zoom"
        >
          <X size={18} />
        </button>
      </div>

      <div className="relative flex h-[calc(100vh-134px)] items-center justify-center px-4">
        <button
          type="button"
          onClick={onPrevious}
          className="absolute left-4 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur hover:bg-white/20"
          aria-label="Previous image"
        >
          <ChevronLeft size={22} />
        </button>
        {activeMedia.type === "video" ? (
          <video
            src={activeMedia.url}
            controls
            autoPlay
            className="max-h-full max-w-full rounded-lg"
          />
        ) : (
          <img
            src={activeMedia.url}
            alt={title}
            className={`max-h-full max-w-full rounded-lg ${isPlate ? "object-contain" : "object-contain"}`}
          />
        )}
        <button
          type="button"
          onClick={onNext}
          className="absolute right-4 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur hover:bg-white/20"
          aria-label="Next image"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <div className="flex h-20 items-center gap-2 overflow-x-auto border-t border-white/10 px-4">
        {mediaItems.map((item, index) => (
          <button
            key={`${item.url}-${index}`}
            type="button"
            onClick={() => onSelect(index)}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 ${
              activeIndex === index ? "border-[#2454ef]" : "border-white/20"
            }`}
          >
            {item.type === "video" ? (
              <span className="flex h-full w-full items-center justify-center bg-slate-950 text-white">
                <PlayCircle size={18} />
              </span>
            ) : (
              <img src={item.url} alt="" className="h-full w-full object-cover" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

const SellerBand = ({ listing, onOpenEnquiry, sellerAd }) => {
  const { st } = useLanguage();
  const owner = listing?.owner || {};
  const sellerName = getListingSellerName(listing, st("Verified Seller"));
  const sellerLegalName =
    owner?.dealerProfile?.legalName || owner?.dealerProfile?.businessName;
  const showSubtitle = sellerLegalName && sellerLegalName !== sellerName;
  const sellerHref = getListingSellerHref(listing, sellerName);
  const locationText = [
    listing?.location?.city,
    listing?.location?.governorate,
    listing?.location?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="overflow-hidden rounded-lg bg-[#2454ef]">
      <div className="relative overflow-hidden p-6">
        {/* map background pattern */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
        <div className="absolute inset-0 bg-[#2454ef]/70" />

        <div className="relative flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-lg font-black text-[#2454ef]">
              {sellerName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              {sellerHref ? (
                <Link
                  href={sellerHref}
                  className="block truncate text-[22px] font-black text-white hover:underline"
                >
                  {sellerName}
                </Link>
              ) : (
                <p className="truncate text-[22px] font-black text-white">
                  {sellerName}
                </p>
              )}
              {showSubtitle ? (
                <p className="truncate text-[14px] font-semibold text-white/80">
                  {sellerLegalName}
                </p>
              ) : null}
              {locationText ? (
                <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-white/80">
                  <Navigation size={14} className="text-black" /> {locationText}
                </p>
              ) : null}
            </div>
          </div>

          {sellerAd?.imageUrl ? (
            <a
              href={sellerAd.href || "#"}
              target="_blank"
              rel="noreferrer"
              className="hidden h-[130px] w-[210px] shrink-0 overflow-hidden rounded-xl shadow-lg sm:block"
            >
              <img
                src={sellerAd.imageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            </a>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 bg-white p-4 sm:grid-cols-3 sm:gap-3">
        <SellerPhoneLink
          number={listing?.vehicleInfo?.mobileNumber || owner?.phone}
          compact
          showMobileLabel
          className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#2454ef] px-2 text-[13px] font-black text-white"
        />
        <SellerPhoneLink
          number={listing?.vehicleInfo?.whatsappNumber || listing?.vehicleInfo?.mobileNumber || owner?.phone}
          whatsapp
          compact
          showMobileLabel
          icon={<WhatsAppIcon size={16} />}
          className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#22c55e] px-2 text-[13px] font-black text-white"
        />
        <SellerPhoneLink
          number={owner?.email}
          email
          compact
          className="flex h-12 items-center justify-center gap-2 rounded-lg border border-[#e4eaf2] text-[13px] font-black text-[#354052]"
        />
      </div>
    </div>
  );
};

const MapBlock = ({ listing }) => {
  const { st } = useLanguage();
  const listingId = listing?._id;
  const location = listing?.location;
  const mapsLink = location?.mapsLink || location?.googleMapsUrl;
  const savedEmbed = getListingMapEmbedUrl(location);
  const needsLookup = Boolean(listingId && mapsLink && !savedEmbed);
  const [lookup, setLookup] = useState(null);
  const currentLookup = lookup?.listingId === listingId && lookup?.mapsLink === mapsLink
    ? lookup
    : null;

  useEffect(() => {
    if (!needsLookup) return;
    const controller = new AbortController();
    getPublicListingMapApi(listingId, controller.signal)
      .then((coordinates) => {
        if (!controller.signal.aborted) setLookup({ listingId, mapsLink, coordinates });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLookup({ listingId, mapsLink, coordinates: null });
      });
    return () => controller.abort();
  }, [listingId, mapsLink, needsLookup]);

  const coordinates = savedEmbed ? location : currentLookup?.coordinates;
  const embed = savedEmbed || getListingMapEmbedUrl(coordinates);
  const address = [location?.city, location?.governorate, location?.country]
    .filter(Boolean)
    .join(", ");
  const mapQuery = embed ? `${coordinates.latitude},${coordinates.longitude}` : address;
  const searchUrl = mapQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
    : "";
  const mapUrl = embed ? searchUrl : getSavedGoogleMapsUrl(mapsLink) || searchUrl;

  return (
    <Section title="Location">
      {embed ? (
        <div className="overflow-hidden rounded-lg">
          <iframe title="Listing location map" className="block h-44 w-full" src={embed} loading="lazy" />
        </div>
      ) : needsLookup && (
        <p role="status" className="text-xs text-slate-500">
          {currentLookup ? "Exact map location unavailable." : "Loading map location..."}
        </p>
      )}
      <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#667085]">
        <MapPin size={13} className="text-[#2454ef]" />
        {address || (embed ? "Pinned location" : st("Location not shared"))}
        {mapUrl ? (
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-[#2454ef]"
          >
            {st("Open Map")}
          </a>
        ) : null}
      </p>
    </Section>
  );
};

const BecomeDealer = ({ onStartListing }) => {
  const { st } = useLanguage();

  return (
    <section className="grid overflow-hidden rounded-lg bg-black text-white md:grid-cols-[1fr_1.35fr]">
      <div className="p-5 sm:p-8">
        <h2 className="text-[26px] font-black leading-8 sm:text-[30px]">
          {st("Become a dealer")}
        </h2>
        <div className="mt-5 space-y-2 text-[13px] font-semibold text-white/80">
          {[
            "List your vehicle",
            "Build your business profile",
            "Feature your listings",
            "Reach serious buyers across the Gulf",
          ].map((item) => (
            <p key={item} className="flex items-center gap-2">
              <Check size={14} />
              {st(item)}
            </p>
          ))}
        </div>
        <button
          type="button"
          onClick={onStartListing}
          className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-lg bg-white px-8 text-[13px] font-black text-black sm:w-auto"
        >
          {st("Start Listing")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-5">
        <img
          src="/images/car5.png"
          alt=""
          className="h-full min-h-56 rounded-lg object-cover"
        />
        <div className="space-y-4">
          <img
            src="/images/car2.png"
            alt=""
            className="h-32 w-full rounded-lg object-cover"
          />
          <img
            src="/images/img5.png"
            alt=""
            className="h-32 w-full rounded-lg object-cover"
          />
        </div>
      </div>
    </section>
  );
};

const ListingCardsSection = ({ currency, items = [], subtitle, title }) => {
  const { st } = useLanguage();

  if (!items.length) return null;

  return (
    <section>
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#2454ef]">
        {st("Top Picks")}
      </p>
      <h2 className="mt-1 text-[28px] font-extrabold leading-8 text-[#111827]">
        {st(title)}
      </h2>
      <p className="mt-1 text-[13px] font-medium text-[#9aa3b2]">
        {st(subtitle)}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <MarketplaceCard
            key={item.id || item._id}
            {...mapListingToCard(item, currency)}
          />
        ))}
      </div>
    </section>
  );
};

const DetailPage = ({ breadcrumbLinks }) => {
  const { listingId } = useParams();
  const router = useRouter();
  const { isAuthenticated, user, isLoading: isAuthLoading } = useAuth();
  const { selectedLocation } = useLocation();
  const { language, st } = useLanguage();
  const { showToast } = useToast();
  const [listing, setListing] = useState(null);
  const selectedCurrency =
    listing?.pricing?.currency ||
    getServiceCountryCurrencyByName(listing?.location?.country) ||
    getServiceCountryCurrency(selectedLocation?.country?.iso2);
  const [ads, setAds] = useState({ listing: [] });
  const [recommendations, setRecommendations] = useState([]);
  const [moreFromSeller, setMoreFromSeller] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportMessage, setReportMessage] = useState("");
  const [reportContactEmail, setReportContactEmail] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);
  const [enquiryError, setEnquiryError] = useState("");
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState(() =>
    getInitialEnquiryForm(null, null),
  );
  const [compareItems, setCompareItems] = useState([]);

  const startListing = () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent("/list-a-vehicle")}`);
      return;
    }

    router.push("/list-a-vehicle");
  };

  useEffect(() => {
    let isActive = true;

    const loadListing = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await getPublicListingByIdApi(listingId);
        if (isActive) setListing(data);
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError.response?.data?.message ||
              "Unable to load listing details",
          );
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    if (listingId && !isAuthLoading) loadListing();

    return () => {
      isActive = false;
    };
  }, [listingId, language, isAuthenticated, isAuthLoading]);

  const categoryKey = getCategoryKey(listing);
  const categoryId = listing?.category?._id || listing?.category;
  const baseConfig = normalizeConfig(categoryConfigs[categoryKey] || carFormConfig);
  const { config } = useListingAttributeConfig(categoryId, baseConfig);
  const searchCategory = getSearchCategoryKey(categoryKey);

  useEffect(() => {
    const refreshCompareItems = () => setCompareItems(getCompareItems());

    void Promise.resolve().then(refreshCompareItems);
    window.addEventListener(COMPARE_CHANGED_EVENT, refreshCompareItems);
    window.addEventListener("storage", refreshCompareItems);

    return () => {
      window.removeEventListener(COMPARE_CHANGED_EVENT, refreshCompareItems);
      window.removeEventListener("storage", refreshCompareItems);
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadAds = async () => {
      try {
        const [listingAds] = await Promise.all([
          getPublicAdvertisementsApi({
            category: AD_CATEGORIES.LISTING_BANNER,
            limit: 4,
            random: true,
            language,
          }),
        ]);

        if (!isActive) return;
        setAds({
          listing: listingAds?.items || [],
        });
      } catch {
        if (isActive) setAds({ listing: [] });
      }
    };

    loadAds();

    return () => {
      isActive = false;
    };
  }, [language]);

  useEffect(() => {
    if (!listing?._id) return undefined;
    let isActive = true;

    const loadRelated = async () => {
      try {
        const data = await searchListingsApi({
          category: searchCategory,
          city: selectedLocation?.city?.name,
          limit: 8,
          sort: "newest",
        });
        const items = (data?.items || []).filter(
          (item) => item.id !== listing._id && item._id !== listing._id,
        );

        if (!isActive) return;
        const currentSellerId = listing.createdByAdmin ? "gulfincart" : listing.owner?._id;
        setRecommendations(items.slice(0, 4));
        setMoreFromSeller(
          items
            .filter(
              (item) =>
                String(item.sellerId || item.owner?._id || "") ===
                String(currentSellerId || ""),
            )
            .slice(0, 4),
        );
      } catch {
        if (isActive) {
          setRecommendations([]);
          setMoreFromSeller([]);
        }
      }
    };

    loadRelated();

    return () => {
      isActive = false;
    };
  }, [
    listing?._id,
    listing?.createdByAdmin,
    listing?.owner,
    searchCategory,
    selectedLocation?.city?.name,
  ]);

  const mediaItems = useMemo(() => getAllMediaItems(listing), [listing]);
  const activeMedia = mediaItems[activeImage] || mediaItems[0];
  const quickFacts = useMemo(
    () => getQuickFacts(listing, config),
    [listing, config],
  );
  const basicItems = useMemo(
    () => getBasicItems(listing, config, selectedCurrency),
    [listing, config, selectedCurrency],
  );
  const specItems = useMemo(
    () => getPrimaryDetailItems(listing, config),
    [listing, config],
  );
  const ownershipItems = useMemo(
    () =>
      ownershipFields
        .map((field) => ({
          label: field.label,
          value:
            field.path === "pricing.price"
              ? formatPrice(listing, selectedCurrency)
              : formatValue(getValue(listing, field.path), field),
        }))
        .filter(
          (item, index, list) =>
            item.value &&
            list.findIndex((candidate) => candidate.label === item.label) ===
              index,
        ),
    [listing, selectedCurrency],
  );
  const locationText =
    [
      listing?.location?.city,
      listing?.location?.governorate,
      listing?.location?.country,
    ]
      .filter(Boolean)
      .join(", ") || "";
  const relatedCopy = getRelatedSectionCopy(categoryKey, config);
  const listingShareUrl =
    typeof window === "undefined" ? "" : window.location.href;
  const listingObjectId = listing?._id || listing?.id || listingId;
  const listingBannerAds = ads.listing.length
    ? ads.listing.slice(0, 4)
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);

  const redirectToSignIn = () => {
    router.push(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  };

  const openEnquiry = () => {
    if (!isAuthenticated) {
      redirectToSignIn();
      return;
    }
    setEnquiryForm(getInitialEnquiryForm(user, selectedLocation));
    setEnquiryError("");
    setEnquirySuccess(false);
    setIsEnquiryOpen(true);
  };

  const submitEnquiry = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      redirectToSignIn();
      return;
    }
    setIsSubmittingEnquiry(true);
    setEnquiryError("");

    try {
      await createListingLeadApi(listingObjectId, {
        ...enquiryForm,
        phone: enquiryForm.phone.replace(/\D/g, ""),
      });
      setEnquirySuccess(true);
      showToast("Enquiry sent successfully", "success");
    } catch (submitError) {
      setEnquiryError(
        submitError.response?.data?.message || "Unable to send enquiry",
      );
    } finally {
      setIsSubmittingEnquiry(false);
    }
  };

  const handleShare = () => setIsShareOpen(true);

  const handleCompare = () => {
    const compareItemsBeforeAdd = getCompareItems();
    const result = addCompareItem({
      id: listing._id,
      title: getTitle(listing),
      image: mediaItems.find((item) => item.type === "image")?.url || mediaItems[0]?.url || "",
      categoryId: listing.category?._id || listing.category,
      categoryName: listing.category?.name || "",
      vehicleFormType: listing.category?.vehicleFormType || "",
    });

    showToast(result.message, result.ok ? "success" : "error");

    if (result.ok) {
      const nextIds = (result.items?.length ? result.items : compareItemsBeforeAdd)
        .map((item) => item.id)
        .filter(Boolean)
        .join(",");

      router.push(nextIds ? `/compare?ids=${encodeURIComponent(nextIds)}` : "/compare");
    }
  };

  const handleDownload = () => {
    const brochureUrl = listing?.media?.brochure?.url;

    if (!brochureUrl) {
      showToast("No brochure is available for this listing.", "error");
      return;
    }

    const link = document.createElement("a");
    link.href = brochureUrl;
    link.download = `${
      getTitle(listing)
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "") || "listing"
    }-brochure`;
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleReport = () => {
    setReportReason("");
    setReportMessage("");
    setReportContactEmail(user?.email || "");
    setReportError("");
    setReportSuccess(false);
    setIsReportOpen(true);
  };

  const submitReport = async (event) => {
    event.preventDefault();

    if (!reportReason) return;

    setIsSubmittingReport(true);
    setReportError("");

    try {
      await reportPublicListingApi(listingObjectId, {
        reason: reportReason,
        message: reportMessage,
        contactEmail: reportContactEmail,
      });
      setReportSuccess(true);
      showToast("Report submitted successfully", "success");
    } catch (submitError) {
      setReportError(
        submitError.response?.data?.message || "Unable to submit report",
      );
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const showPreviousImage = () => {
    setActiveImage((current) =>
      current === 0 ? mediaItems.length - 1 : current - 1,
    );
  };

  const showNextImage = () => {
    setActiveImage((current) => (current + 1) % mediaItems.length);
  };

  const activeCompareItems = compareItems.filter((item) => item.id);
  const isCurrentListingInCompare = activeCompareItems.some(
    (item) => item.id === String(listing?._id || listing?.id || ""),
  );
  const shouldShowFloatingCompareAdd =
    activeCompareItems.length > 0 &&
    activeCompareItems.length < 3 &&
    categoryId &&
    activeCompareItems[0]?.categoryId === String(categoryId) &&
    !isCurrentListingInCompare;

  if (isLoading) {
    return <ListingDetailSkeleton />;
  }

  if (error || !listing) {
    return (
      <div className="flex min-h-[520px] items-center justify-center bg-[#f5f7fb] px-4">
        <div className="rounded-lg border border-[#e4eaf2] bg-white p-8 text-center">
          <h1 className="text-xl font-black text-[#111827]"><LocalizedText>{"Listing not available"}</LocalizedText></h1>
          <p className="mt-2 text-sm font-semibold text-[#ef4444]">{error}</p>
          <Link
            href="/search"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#2454ef] px-5 text-sm font-black text-white"
          >
            {st("Back to Search")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <div className="site-container py-5">
        <nav aria-label={st("Breadcrumbs")} className="mb-4 flex items-center gap-2 text-[12px] font-bold text-[#7d8797]">
          <Link href={breadcrumbLinks?.home || "/"}><LocalizedText>{"Home"}</LocalizedText></Link>
          <ChevronRight size={13} />
          <Link href={breadcrumbLinks?.category || buildCategorySearchHref(searchCategory)}>
            {breadcrumbLinks?.categoryLabel || st(config.label)}
          </Link>
          <ChevronRight size={13} />
          <span className="truncate text-[#2454ef]">{getTitle(listing)}</span>
        </nav>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-6">
          <main className="space-y-4">
            <section className="overflow-hidden rounded-lg border border-[#e4eaf2] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.035)]">
              <div
                className={`relative aspect-[1.35] overflow-hidden sm:aspect-[1.9] ${
                  categoryKey === "SPECIAL_NUMBER"
                    ? "bg-[#2d2f33]"
                    : "bg-[#eef2f7]"
                }`}
              >
                {activeMedia?.type === "video" ? (
                  <video
                    src={activeMedia.url}
                    controls
                    className="h-full w-full bg-black object-contain"
                  />
                ) : (
                  <ListingResponsiveImage
                    src={activeMedia?.url}
                    variants={activeMedia?.variants}
                    sizes="(min-width: 1024px) 75vw, 100vw"
                    loading="eager"
                    fetchPriority="high"
                    alt={getTitle(listing)}
                    className={`h-full w-full object-center ${
                      categoryKey === "SPECIAL_NUMBER"
                        ? "object-contain p-4 sm:p-8"
                        : "object-contain p-2 sm:p-4"
                    }`}
                  />
                )}
                {activeMedia?.type === "image" ? (
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    className="absolute inset-0 cursor-zoom-in"
                    aria-label="Open zoomed image view"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  className="absolute left-3 top-3 inline-flex h-9 items-center gap-2 rounded-full bg-black/70 px-3 text-[11px] font-black text-white shadow transition hover:bg-black/85"
                  aria-label="Open all listing photos fullscreen"
                >
                  <ZoomIn size={14} /><LocalizedText>{"View photos"}</LocalizedText></button>
                {shouldShowFloatingCompareAdd ? (
                  <button
                    type="button"
                    onClick={handleCompare}
                    className="absolute left-1/2 top-3 z-20 inline-flex h-9 -translate-x-1/2 items-center gap-2 rounded-full bg-[#07111f] px-4 text-[11px] font-black text-white shadow-xl shadow-slate-950/25 ring-1 ring-white/15 transition hover:bg-[#111827]"
                  >
                    <BarChart2 size={14} />
                    {st("Compare")}
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-[#07111f]">
                      {activeCompareItems.length}/3
                    </span>
                  </button>
                ) : null}
                <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold text-white">
                  {activeImage + 1}/{mediaItems.length}
                </span>
                <SaveVehicleButton
                  listingId={listing?._id}
                  initialSaved={listing?.isSaved}
                  label=""
                  savedLabel=""
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#526174] shadow"
                  iconSize={16}
                />
              </div>
              <div className="scrollbar-none flex gap-2 overflow-x-auto p-3">
                {mediaItems.map((item, index) => (
                  <button
                    key={`${item.url}-${index}`}
                    onClick={() => setActiveImage(index)}
                    className={`h-16 shrink-0 overflow-hidden rounded-md border-2 ${
                      activeImage === index ? "border-[#2454ef]" : "border-transparent"
                    }`}
                  >
                    {item.type === "video" ? (
                      <span className="flex h-full w-24 items-center justify-center bg-slate-950 text-white">
                        <PlayCircle size={20} />
                      </span>
                    ) : (
                      <ListingResponsiveImage
                        src={item.url}
                        variants={item.variants}
                        sizes="96px"
                        alt=""
                        className="h-full w-auto max-w-none object-contain"
                      />
                    )}
                  </button>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {quickFacts.map((chip) => (
                <SpecChip key={chip.label} {...chip} />
              ))}
            </div>

            <Section title="Basic Information">
              <DetailGrid items={basicItems} />
            </Section>

            <Section title={getPrimarySectionTitle(categoryKey, config)}>
              <DetailGrid items={specItems} />
            </Section>

            {shouldShowOwnershipSection(categoryKey, ownershipItems) ? (
              <Section title="Registration & Ownership">
                <DetailGrid items={ownershipItems} />
              </Section>
            ) : null}

            {(config.featureGroups || []).map((group) => (
              <div key={group.key} className="space-y-4">
                <Section title={group.label}>
                  <FeaturePills
                    items={listing.features?.[group.key] || []}
                    mode={group.key === "comfort" ? "detailed" : "check"}
                    options={group.options}
                  />
                </Section>
                {group.key === "comfort" && listingBannerAds[0] ? (
                  <ListingBannerAd ad={listingBannerAds[0]} />
                ) : null}
              </div>
            ))}

            <Section title={categoryKey === "SPECIAL_NUMBER" ? "Plate Description" : "Vehicle Description"}>
              <p className="text-[12px] font-semibold leading-6 text-[#536174]">
                {listing.vehicleInfo?.description ||
                  "This listing is maintained in excellent condition with verified seller information, clear media, and complete marketplace details."}
              </p>
            </Section>

            <SellerBand
              listing={listing}
              onOpenEnquiry={openEnquiry}
            />
            <MapBlock listing={listing} />
          </main>

          <ContactSidebar
            currency={selectedCurrency}
            listing={listing}
            onCompare={handleCompare}
            onDownload={handleDownload}
            onOpenEnquiry={openEnquiry}
            onReport={handleReport}
            onShare={handleShare}
          />
        </div>

        <div className="mt-8 space-y-9">
          {listingBannerAds[1] ? <ListingBannerAd ad={listingBannerAds[1]} /> : null}

          <BecomeDealerBanner />
          <ListingCardsSection
            currency={selectedCurrency}
            items={recommendations}
            title={relatedCopy.title}
            subtitle={relatedCopy.subtitle}
          />
          <ListingCardsSection
            currency={selectedCurrency}
            items={
              moreFromSeller.length
                ? moreFromSeller
                : recommendations.slice(0, 4)
            }
            title={relatedCopy.dealerTitle}
            subtitle={relatedCopy.dealerSubtitle}
          />
        </div>
      </div>

      {isAuthenticated && isEnquiryOpen ? (
        <EnquiryModal
          error={enquiryError}
          form={enquiryForm}
          isSubmitting={isSubmittingEnquiry}
          listing={listing}
          onChange={(field, value) =>
            setEnquiryForm((previous) => ({ ...previous, [field]: value }))
          }
          onClose={() => setIsEnquiryOpen(false)}
          onSubmit={submitEnquiry}
          success={enquirySuccess}
        />
      ) : null}

      <ShareModal
        description="Share this listing with a buyer, seller, or teammate."
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={getTitle(listing)}
        url={listingShareUrl}
      />

      <ReportListingModal
        error={reportError}
        isOpen={isReportOpen}
        isSubmitting={isSubmittingReport}
        message={reportMessage}
        onClose={() => setIsReportOpen(false)}
        onMessageChange={setReportMessage}
        onReasonChange={setReportReason}
        onSubmit={submitReport}
        reason={reportReason}
        success={reportSuccess}
      />

      {isLightboxOpen ? (
        <ImageLightbox
          activeIndex={activeImage}
          mediaItems={mediaItems}
          isPlate={categoryKey === "SPECIAL_NUMBER"}
          onClose={() => setIsLightboxOpen(false)}
          onNext={showNextImage}
          onPrevious={showPreviousImage}
          onSelect={setActiveImage}
          title={getTitle(listing)}
        />
      ) : null}
    </div>
  );
};

export default DetailPage;
