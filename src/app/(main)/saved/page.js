"use client";

/* eslint-disable @next/next/no-img-element */

import {
  AlertTriangle,
  Check,
  ChevronDown,
  Loader2,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";

import MarketplaceCard from "@/components/cards/MarketplaceCard";
import { ROUTES } from "@/constants/routes";
import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import { useToast } from "@/context/ToastContext";
import { getBrandOptionsApi } from "@/modules/catalog/api/catalogApi";
import { getPublicAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import {
  AD_CATEGORIES,
  DESKTOP_LISTING_BANNER_EVERY,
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
import {
  getSavedVehiclesApi,
  removeSavedVehicleApi,
} from "@/modules/savedVehicles/api/savedVehicleApi";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import ProtectedRoute from "@/routes/ProtectedRoute";
import { getUiAssetUrl } from "@/utils/uiAssets";

const maxModelYear = new Date().getFullYear() + 1;

const rangeDefaults = {
  minPrice: 0,
  maxPrice: 100000,
  minYear: 1990,
  maxYear: maxModelYear,
  minMileage: 0,
  maxMileage: 500000,
};

const initialFilters = {
  search: "",
  listingType: "",
  condition: "",
  category: "",
  brand: "",
  fuelType: "",
  transmission: "",
  ...rangeDefaults,
};

const fallbackBrands = [
  { value: "mercedes", label: "Mercedes", logoText: "MB" },
  { value: "bmw", label: "BMW", logoText: "BMW" },
  { value: "toyota", label: "Toyota", logoText: "T" },
  { value: "acura", label: "Acura", logoText: "A" },
  { value: "aston-martin", label: "Aston Martin", logoText: "AM" },
  { value: "baic", label: "BAIC", logoText: "BA" },
];

const conditionOptions = [
  { value: "NEW", label: "New" },
  { value: "USED", label: "Used" },
];

const fuelOptions = ["Diesel", "Petrol", "Electric", "Hybrid", "Plug In Hybrid"];
const transmissionOptions = ["Automatic", "Manual", "Semi-Auto"];
const TOP_LISTING_BANNER_ROTATION_MS = 5000;

const normalizeText = (value = "") => String(value).trim().toLowerCase();
const normalizeSearchInput = (value = "") => {
  const normalized = normalizeText(value).replace(/\s+/g, " ");

  if (normalized === "cars") return "car";
  if (normalized === "vehicles") return "vehicle";

  return normalized;
};
const normalizeOptionKey = (value = "") =>
  normalizeText(value).replace(/[ _]+/g, "-");
const clampNumber = (value, fallback, min, max) => {
  if (value === undefined || value === null || value === "") return fallback;

  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.min(max, Math.max(min, number));
};
const getBrandLabel = (brand) => brand?.name || brand?.label || brand?.brandName || "Brand";
const getBrandLogoUrl = (brand) =>
  brand?.brandLogo?.url ||
  brand?.logo?.url ||
  brand?.logoUrl ||
  brand?.image?.url ||
  "";

const FUEL_TYPE_IMAGE_BASE_URL = getUiAssetUrl("ui/search/fuel-type");

const fuelIconImageMap = {
  diesel: `${FUEL_TYPE_IMAGE_BASE_URL}/diesel.webp`,
  petrol: `${FUEL_TYPE_IMAGE_BASE_URL}/petrol.webp`,
  electric: `${FUEL_TYPE_IMAGE_BASE_URL}/electric.webp`,
  hybrid: `${FUEL_TYPE_IMAGE_BASE_URL}/hybrid.webp`,
  "plug-in-hybrid": `${FUEL_TYPE_IMAGE_BASE_URL}/plug-in-hybrid.webp`,
};

const mapListingToCard = (listing, currency) => ({
  image: listing?.image || "/images/car1.png",
  imageVariants: listing?.imageVariants || listing?.media?.featuredImage?.variants || [],
  isFeatured: listing?.isFeatured,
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
  location: listing?.location,
  seller: listing?.dealer,
  sellerHref: listing?.sellerPath || listing?.sellerCanonicalPath || "",
  sellerId: listing?.sellerId,
  sellerType: listing?.sellerType,
  sellerVerified: listing?.sellerType === "dealer" || listing?.sellerType === "admin",
  views: Number(listing?.views || 0).toLocaleString("en-US"),
  publishedAt: listing?.publishedAt,
  listingId: listing?.id,
  isSaved: true,
  isSold: listing?.isSold,
  isExpired: listing?.isExpired,
  unavailableReason: listing?.unavailableReason,
  href: listing?.canonicalPath || `/listing/${listing?.id}`,
});

const CheckboxMark = ({ checked }) => (
  <span
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
      checked ? "border-[#2454ef] bg-[#2454ef]" : "border-[#dbe2ee] bg-white"
    }`}
  >
    {checked ? <Check size={11} strokeWidth={2.2} className="text-white" /> : null}
  </span>
);

const FilterSection = ({ children, defaultOpen = true, title }) => {
  const { st } = useLanguage();
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-[#eef2f7] px-4 py-[18px] last:border-b-0">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-[14px] font-bold leading-none text-[#202938]">{st(title)}</span>
        <ChevronDown
          size={15}
          className={`text-[#a5b3c7] transition ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen ? <div className="mt-4">{children}</div> : null}
    </section>
  );
};

const PillToggleGroup = ({ options, value, onChange, columns = 2 }) => {
  const { st } = useLanguage();

  return (
    <div className={`grid gap-2 ${columns === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
      {options.map((option) => {
        const checked = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(checked ? "" : option.value)}
            className={`h-9 rounded-[10px] border text-[13px] font-semibold transition ${
              checked
                ? "border-[#2454ef] bg-[#2454ef] text-white"
                : "border-[#e5ebf4] bg-[#f8fafc] text-[#64748b] hover:border-[#cfd9e8]"
            }`}
          >
            {st(option.label)}
          </button>
        );
      })}
    </div>
  );
};

const OptionCheckboxList = ({ options, selected, onChange, imageMap }) => {
  const { st } = useLanguage();

  return (
    <div className="scrollbar-none space-y-3 overflow-y-auto pr-1">
      {options.map((option) => {
        const checked = selected === option.value;
        const imageUrl = imageMap?.[normalizeOptionKey(option.value)];

        return (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#596579]"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onChange(checked ? "" : option.value)}
              className="sr-only"
            />
            <CheckboxMark checked={checked} />
            {imageUrl ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                <img src={imageUrl} alt="" className="h-5 w-5 object-contain" loading="lazy" />
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate">{st(option.label)}</span>
          </label>
        );
      })}
    </div>
  );
};

const BrandFilter = ({ brands, isLoading, selected, onChange }) => {
  const { st } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const normalizedSearch = normalizeText(searchTerm);
  const options = brands.length
    ? brands.map((brand) => ({
        value: brand._id || brand.id || getBrandLabel(brand),
        label: getBrandLabel(brand),
        logoUrl: getBrandLogoUrl(brand),
        logoText: getBrandLabel(brand).slice(0, 2).toUpperCase(),
      }))
    : fallbackBrands;
  const visibleOptions = normalizedSearch
    ? options.filter((option) => normalizeText(option.label).includes(normalizedSearch))
    : options;

  return (
    <FilterSection title="Brand">
      <div className="flex h-9 items-center gap-2 rounded-[9px] border border-[#e7edf5] bg-white px-3">
        <Search size={14} className="text-[#b4bfce]" />
        <input
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder={st("Search a Brand or Model")}
          className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-[#5d6878] outline-none placeholder:text-[#c5cfdd]"
        />
      </div>

      {isLoading ? (
        <p className="mt-3 text-xs font-medium text-[#8a97aa]">{st("Loading brands...")}</p>
      ) : null}

      <div className="scrollbar-none mt-3 max-h-[190px] space-y-3 overflow-y-auto pr-1">
        {visibleOptions.map((option) => {
          const checked = selected === option.value;

          return (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#596579]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onChange(checked ? "" : option.value)}
                className="sr-only"
              />
              <CheckboxMark checked={checked} />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f5f7fb] text-[9px] font-semibold text-[#657287]">
                {option.logoUrl ? (
                  <img src={option.logoUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  option.logoText
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">{st(option.label)}</span>
            </label>
          );
        })}
      </div>
    </FilterSection>
  );
};

const formatRangeValue = (value, config) => {
  const numericValue = Number(value);
  const formatted = Number.isFinite(numericValue)
    ? numericValue.toLocaleString("en-US", { useGrouping: config.useGrouping !== false })
    : value;
  const prefix =
    config.valuePrefix !== undefined
      ? config.valuePrefix
      : config.prefix
        ? `${config.prefix} `
        : "";
  const suffix =
    config.valueSuffix !== undefined
      ? config.valueSuffix
      : config.suffix
        ? ` ${config.suffix}`
        : "";

  return `${prefix}${formatted}${suffix}`;
};

const RangeFilter = ({ config, filters, onRangeCommit }) => {
  const minValue = clampNumber(filters[config.minKey], config.min, config.min, config.max);
  const maxValue = clampNumber(filters[config.maxKey], config.max, config.min, config.max);
  const safeMin = Math.min(minValue, maxValue);
  const safeMax = Math.max(minValue, maxValue);
  const rangeSize = Math.max(config.max - config.min, 1);
  const [localMin, setLocalMin] = useState(safeMin);
  const [localMax, setLocalMax] = useState(safeMax);
  const [activeHandle, setActiveHandle] = useState(null);
  const isInteractingRef = useRef(false);
  const trackRef = useRef(null);
  const commitTimerRef = useRef(null);
  const latestValuesRef = useRef({ min: safeMin, max: safeMax });

  const clearCommitTimer = useCallback(() => {
    if (commitTimerRef.current) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
  }, []);

  const commitRange = useCallback(
    (nextMin = latestValuesRef.current.min, nextMax = latestValuesRef.current.max) => {
      clearCommitTimer();

      if (nextMin === safeMin && nextMax === safeMax) {
        return;
      }

      onRangeCommit(config, nextMin, nextMax);
    },
    [clearCommitTimer, config, onRangeCommit, safeMax, safeMin],
  );

  const scheduleCommit = useCallback(
    (nextMin, nextMax) => {
      latestValuesRef.current = { min: nextMin, max: nextMax };
      clearCommitTimer();
      commitTimerRef.current = window.setTimeout(() => {
        commitRange(nextMin, nextMax);
      }, 450);
    },
    [clearCommitTimer, commitRange],
  );

  useEffect(() => {
    if (!isInteractingRef.current) {
      setLocalMin(safeMin);
      setLocalMax(safeMax);
      latestValuesRef.current = { min: safeMin, max: safeMax };
    }
  }, [safeMin, safeMax]);

  useEffect(() => () => clearCommitTimer(), [clearCommitTimer]);

  const minPercent = ((localMin - config.min) / rangeSize) * 100;
  const maxPercent = ((localMax - config.min) / rangeSize) * 100;
  const minZ = activeHandle ? (activeHandle === "min" ? 30 : 20) : minPercent > 50 ? 30 : 20;
  const maxZ = activeHandle ? (activeHandle === "max" ? 30 : 20) : minPercent > 50 ? 20 : 30;

  const stepValue = (raw) => {
    const stepped = config.step
      ? Math.round((raw - config.min) / config.step) * config.step + config.min
      : raw;
    return Math.min(Math.max(stepped, config.min), config.max);
  };

  const commitMin = (rawValue) => {
    const next = Math.min(stepValue(rawValue), localMax);
    setLocalMin(next);
    scheduleCommit(next, localMax);
  };

  const commitMax = (rawValue) => {
    const next = Math.max(stepValue(rawValue), localMin);
    setLocalMax(next);
    scheduleCommit(localMin, next);
  };

  useEffect(() => {
    if (!activeHandle) return undefined;
    const release = () => {
      commitRange();
      isInteractingRef.current = false;
      setActiveHandle(null);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [activeHandle, commitRange]);

  const valueFromClientX = (clientX) => {
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    return stepValue(config.min + ratio * rangeSize);
  };

  const handleTrackPointerDown = (event) => {
    if (event.target.tagName === "INPUT") return;
    const startValue = valueFromClientX(event.clientX);
    const target = Math.abs(startValue - localMin) <= Math.abs(startValue - localMax) ? "min" : "max";

    isInteractingRef.current = true;
    setActiveHandle(target);
    (target === "min" ? commitMin : commitMax)(startValue);

    const handlePointerMove = (moveEvent) => {
      const value = valueFromClientX(moveEvent.clientX);
      (target === "min" ? commitMin : commitMax)(value);
    };
    const handlePointerUp = () => {
      commitRange();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const thumbClasses =
    "pointer-events-none absolute inset-x-0 top-1/2 h-7 w-full -translate-y-1/2 appearance-none bg-transparent " +
    "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[#d6deea] [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-sm [&::-moz-range-thumb]:transition-transform [&::-moz-range-thumb]:duration-150 [&::-moz-range-thumb]:hover:scale-110 [&::-moz-range-thumb]:active:scale-125 " +
    "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[#d6deea] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:active:scale-125";

  return (
    <FilterSection title={config.label}>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-[#566176]">
          <span>{formatRangeValue(localMin, config)}</span>
          <span>{formatRangeValue(localMax, config)}</span>
        </div>

        <div ref={trackRef} onPointerDown={handleTrackPointerDown} className="relative h-6 cursor-pointer px-1">
          <div className="absolute left-1 right-1 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#d5dde9]" />
          <div
            className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#5f6877]"
            style={{
              left: `calc(${minPercent}% + 4px)`,
              right: `calc(${100 - maxPercent}% + 4px)`,
            }}
          />
          <input
            type="range"
            min={config.min}
            max={config.max}
            step={config.step}
            value={localMin}
            onChange={(event) => commitMin(Number(event.target.value))}
            onPointerDown={() => {
              isInteractingRef.current = true;
              setActiveHandle("min");
            }}
            aria-label={`${config.label} minimum`}
            style={{ zIndex: minZ }}
            className={thumbClasses}
          />
          <input
            type="range"
            min={config.min}
            max={config.max}
            step={config.step}
            value={localMax}
            onChange={(event) => commitMax(Number(event.target.value))}
            onPointerDown={() => {
              isInteractingRef.current = true;
              setActiveHandle("max");
            }}
            aria-label={`${config.label} maximum`}
            style={{ zIndex: maxZ }}
            className={thumbClasses}
          />
        </div>

        {config.showInputs ? (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="block rounded-lg border border-[#edf1f7] bg-white px-3 py-2 transition-colors duration-150 focus-within:border-[#5f6877]">
              <span className="block text-[11px] font-medium text-[#8a96a8]">
                {config.minCaption || "Minimum"}
              </span>
              <span className="mt-1 flex items-center gap-1">
                {config.valuePrefix || config.prefix ? (
                  <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                    {(config.valuePrefix || config.prefix).trim()}
                  </span>
                ) : null}
                <input
                  type="number"
                  min={config.min}
                  max={config.max}
                  step={config.step}
                  value={localMin}
                  onChange={(event) => commitMin(Number(event.target.value))}
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#202938] outline-none"
                />
                {config.valueSuffix || config.suffix ? (
                  <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                    {(config.valueSuffix || config.suffix).trim()}
                  </span>
                ) : null}
              </span>
            </label>
            <label className="block rounded-lg border border-[#edf1f7] bg-white px-3 py-2 transition-colors duration-150 focus-within:border-[#5f6877]">
              <span className="block text-[11px] font-medium text-[#8a96a8]">
                {config.maxCaption || "Maximum"}
              </span>
              <span className="mt-1 flex items-center gap-1">
                {config.valuePrefix || config.prefix ? (
                  <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                    {(config.valuePrefix || config.prefix).trim()}
                  </span>
                ) : null}
                <input
                  type="number"
                  min={config.min}
                  max={config.max}
                  step={config.step}
                  value={localMax}
                  onChange={(event) => commitMax(Number(event.target.value))}
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#202938] outline-none"
                />
                {config.valueSuffix || config.suffix ? (
                  <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                    {(config.valueSuffix || config.suffix).trim()}
                  </span>
                ) : null}
              </span>
            </label>
          </div>
        ) : null}

        <div className="flex items-center justify-between text-[10px] font-bold text-[#8b9aaf]">
          <span>{config.minCaption || "Minimum"}</span>
          <span>{config.maxCaption || "Maximum"}</span>
        </div>
      </div>
    </FilterSection>
  );
};

const rangeConfigs = [
  {
    label: "Budget",
    minKey: "minPrice",
    maxKey: "maxPrice",
    min: rangeDefaults.minPrice,
    max: rangeDefaults.maxPrice,
    step: 1000,
    prefix: "BHD",
    showInputs: true,
  },
  {
    label: "Model Year",
    minKey: "minYear",
    maxKey: "maxYear",
    min: rangeDefaults.minYear,
    max: rangeDefaults.maxYear,
    step: 1,
  },
  {
    label: "Mileage",
    minKey: "minMileage",
    maxKey: "maxMileage",
    min: rangeDefaults.minMileage,
    max: rangeDefaults.maxMileage,
    step: 1000,
    suffix: "km",
    showInputs: true,
  },
];

const SavedVehiclesContent = () => {
  const { language, st } = useLanguage();
  const { showToast } = useToast();
  const { selectedCountry } = useLocation();
  const selectedCountryIso = selectedCountry?.iso2 || "";
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const displayRangeConfigs = useMemo(
    () =>
      rangeConfigs.map((config) =>
        config.minKey === "minPrice" ? { ...config, valuePrefix: `${selectedCurrency} ` } : config
      ),
    [selectedCurrency],
  );
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ totalItems: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [brands, setBrands] = useState([]);
  const [isBrandLoading, setIsBrandLoading] = useState(false);
  const [removeCandidate, setRemoveCandidate] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [adPlacements, setAdPlacements] = useState({
    small: [],
    listing: [],
  });
  const [activeTopListingAdIndex, setActiveTopListingAdIndex] = useState(0);

  const apiParams = useMemo(() => {
    const params = { page: 1, limit: 24 };

    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value === "") return;
      if (rangeDefaults[key] !== undefined && Number(value) === rangeDefaults[key]) return;

      params[key] = value;
    });

    return params;
  }, [appliedFilters]);

  useEffect(() => {
    let isActive = true;

    const loadBrands = async () => {
      setIsBrandLoading(true);

      try {
        const data = await getBrandOptionsApi({ status: "ACTIVE", language });

        if (isActive) {
          setBrands(data?.items || data || []);
        }
      } catch {
        if (isActive) {
          setBrands([]);
        }
      } finally {
        if (isActive) {
          setIsBrandLoading(false);
        }
      }
    };

    loadBrands();

    return () => {
      isActive = false;
    };
  }, [language]);

  useEffect(() => {
    let isActive = true;

    const loadAds = async () => {
      try {
        const [smallAds, listingAds] = await Promise.all([
          getPublicAdvertisementsApi({
            category: AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE,
            countryIso: selectedCountryIso,
            limit: 8,
            random: true,
            language,
          }),
          getPublicAdvertisementsApi({
            category: AD_CATEGORIES.LISTING_BANNER,
            countryIso: selectedCountryIso,
            limit: 4,
            random: true,
            language,
          }),
        ]);

        if (!isActive) return;

        setAdPlacements({
          small: smallAds?.items || [],
          listing: listingAds?.items || [],
        });
      } catch {
        if (isActive) {
          setAdPlacements({ small: [], listing: [] });
        }
      }
    };

    loadAds();

    return () => {
      isActive = false;
    };
  }, [language, selectedCountryIso]);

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

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setAppliedFilters((current) => ({
        ...current,
        search: normalizeSearchInput(filters.search),
      }));
    }, 400);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [filters.search]);

  useEffect(() => {
    let isActive = true;

    const loadSavedVehicles = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await getSavedVehiclesApi(apiParams);

        if (!isActive) return;

        setItems(data?.items || []);
        setPagination(data?.pagination || { totalItems: 0 });
      } catch (loadError) {
        if (!isActive) return;

        setItems([]);
        setError(loadError.response?.data?.message || "Unable to load saved vehicles");
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    loadSavedVehicles();

    return () => {
      isActive = false;
    };
  }, [apiParams]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));

    if (key !== "search") {
      setAppliedFilters((current) => ({ ...current, [key]: value }));
    }
  };

  const updateRangeFilter = useCallback((config, minValue, maxValue) => {
    setFilters((current) => ({
      ...current,
      [config.minKey]: minValue,
      [config.maxKey]: maxValue,
    }));
    setAppliedFilters((current) => ({
      ...current,
      [config.minKey]: minValue,
      [config.maxKey]: maxValue,
    }));
  }, []);

  const clearFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
  };

  const removeListing = async (listingId) => {
    setIsRemoving(true);

    try {
      await removeSavedVehicleApi(listingId);
      setItems((current) => current.filter((item) => item.id !== listingId));
      setPagination((current) => ({
        ...current,
        totalItems: Math.max(0, Number(current.totalItems || 0) - 1),
      }));
      showToast(st("Vehicle removed from saved list"), "success");
      setRemoveCandidate(null);
    } catch (removeError) {
      showToast(
        st(removeError.response?.data?.message || "Unable to remove saved vehicle"),
        "error",
      );
    } finally {
      setIsRemoving(false);
    }
  };

  const listingBannerAds = adPlacements.listing.length
    ? adPlacements.listing.slice(0, 4)
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);
  const smallAds = adPlacements.small.length
    ? adPlacements.small
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE);
  const listingBannerAd = listingBannerAds[0] || null;
  const smallAdSlots = useMemo(
    () => getIrregularSmallAdSlots(items.length),
    [items.length],
  );
  const listingGridSlotCount =
    items.length + (smallAds.length ? smallAdSlots.size : 0);
  const listingGridItems = [];
  let renderedCardSlots = 0;

  items.forEach((listing, index) => {
    const listingPosition = index + 1;
    const listingKey = listing?.id || listing?._id || index;

    renderedCardSlots += 1;
    listingGridItems.push({
      key: `listing-${listingKey}`,
      type: "listing",
      listing,
    });

    if (listingBannerAds.length) {
      getListingBannerPlacementsForSlot(renderedCardSlots).forEach((placement) => {
        listingGridItems.push({
          ...placement,
          key: `banner-after-listing-${listingKey}-${placement.key}`,
          type: "banner",
        });
      });
    }

    if (smallAdSlots.has(listingPosition) && smallAds.length) {
      renderedCardSlots += 1;
      listingGridItems.push({
        key: `small-ad-${listingKey}-${renderedCardSlots}`,
        type: "small-ad",
        ad: smallAds[index % smallAds.length],
      });

      if (listingBannerAds.length) {
        getListingBannerPlacementsForSlot(renderedCardSlots).forEach((placement) => {
          listingGridItems.push({
            ...placement,
            key: `banner-after-small-ad-${listingKey}-${placement.key}`,
            type: "banner",
          });
        });
      }
    }
  });

  const filterPanel = (
    <>
      <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 border-b border-[#eef2f7] bg-white px-4">
        <span className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-[#2454ef]" />
          <h2 className="text-[15px] font-bold text-[#202938]">{st("Filters")}</h2>
        </span>
        <button
          type="button"
          onClick={() => setIsFiltersOpen(false)}
          className="rounded-full p-1 text-slate-400 lg:hidden"
          aria-label={st("Close filters")}
        >
          <X size={18} />
        </button>
      </div>

      <div>
        <FilterSection title="Search">
          <div className="flex h-10 items-center gap-2 rounded-lg border border-[#eef2f7] bg-white px-3">
            <Search size={15} className="text-[#b4bfce]" />
            <input
              value={filters.search}
              onChange={(event) => updateFilter("search", event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-[#5d6878] outline-none placeholder:text-[#b8c2d1]"
              placeholder={st("Search vehicles, brands...")}
            />
          </div>
        </FilterSection>

        <FilterSection title="Listing Type">
          <PillToggleGroup
            options={[
              { value: "VEHICLE", label: "Vehicle" },
              { value: "EQUIPMENT", label: "Equipment" },
            ]}
            value={filters.category}
            onChange={(value) => updateFilter("category", value)}
          />
        </FilterSection>

        <FilterSection title="Purpose">
          <PillToggleGroup
            options={[
              { value: "SALE", label: "Sale" },
              { value: "RENT", label: "Rent" },
            ]}
            value={filters.listingType}
            onChange={(value) => updateFilter("listingType", value)}
          />
        </FilterSection>

        <BrandFilter
          brands={brands}
          isLoading={isBrandLoading}
          selected={filters.brand}
          onChange={(value) => updateFilter("brand", value)}
        />

        <FilterSection title="Condition">
          <PillToggleGroup
            options={conditionOptions}
            value={filters.condition}
            onChange={(value) => updateFilter("condition", value)}
            columns={1}
          />
        </FilterSection>

        <FilterSection title="Fuel Type">
          <OptionCheckboxList
            options={fuelOptions.map((item) => ({ value: item, label: item }))}
            selected={filters.fuelType}
            onChange={(value) => updateFilter("fuelType", value)}
            imageMap={fuelIconImageMap}
          />
        </FilterSection>

        <FilterSection title="Transmission" defaultOpen={false}>
          <OptionCheckboxList
            options={transmissionOptions.map((item) => ({ value: item, label: item }))}
            selected={filters.transmission}
            onChange={(value) => updateFilter("transmission", value)}
          />
        </FilterSection>

        {displayRangeConfigs.map((config) => (
          <RangeFilter
            key={config.label}
            config={config}
            filters={filters}
            onRangeCommit={updateRangeFilter}
          />
        ))}

        <div className="px-4 py-4">
          <button
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#e3e9f2] text-sm font-black text-slate-500 hover:border-[#cfd9e8] hover:text-slate-700"
            type="button"
            onClick={clearFilters}
          >
            <X size={17} />
            {st("Clear filters")}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <main className="min-h-screen bg-[#f6f8fb] pb-12 sm:pb-16">
      <div className="border-b border-[#e7edf5] bg-white">
        <div className="site-container flex h-12 items-center gap-2 text-sm font-semibold text-slate-500 sm:h-16">
          <Link href={ROUTES.HOME} className="hover:text-[#2454ef]">{st("Home")}</Link>
          <span>/</span>
          <span className="text-slate-800">{st("Saved Vehicles")}</span>
        </div>
      </div>

      <div className="site-container grid items-start gap-4 py-4 sm:gap-5 sm:py-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden h-fit overflow-hidden rounded-[10px] border border-[#e5ebf3] bg-white shadow-none lg:sticky lg:top-[88px] lg:block">
          {filterPanel}
        </aside>

        {isFiltersOpen ? (
          <div
            className="fixed inset-0 z-50 bg-slate-950/45 lg:hidden"
            onClick={() => setIsFiltersOpen(false)}
          >
            <aside
              className="ml-auto h-full w-[min(88vw,360px)] overflow-y-auto bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              {filterPanel}
            </aside>
          </div>
        ) : null}

        <section>
          <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
            <div>
              <h1 className="text-xl font-black text-slate-950 sm:text-2xl">{st("Saved Vehicles")}</h1>
              <p className="text-sm font-semibold text-slate-500">
                {st("Available results")} ({pagination.totalItems || 0})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsFiltersOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[#e3e9f2] bg-white px-3 text-sm font-black text-slate-600 lg:hidden"
            >
              <SlidersHorizontal size={16} />
              {st("Filters")}
            </button>
          </div>

          {isLoading ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl bg-white">
              <Loader2 className="animate-spin text-[#2454ef]" size={28} />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm font-semibold text-red-700">
              {st(error)}
            </div>
          ) : items.length ? (
            <>
              <RotatingListingBanner
                ads={listingBannerAds}
                activeIndex={activeTopListingAdIndex}
                className="mb-4"
              />
              <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {listingGridItems.map((item) => (
                  <Fragment key={item.key}>
                    {item.type === "listing" ? (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setRemoveCandidate(item.listing)}
                          className="absolute right-2 top-2 z-10 inline-flex h-6 items-center gap-1 rounded-full bg-white px-2 text-[10px] font-black text-red-500 shadow-sm"
                        >
                          <Trash2 size={12} />
                          {st("Remove")}
                        </button>
                        <MarketplaceCard {...mapListingToCard(item.listing, selectedCurrency)} actions={false} />
                      </div>
                    ) : null}
                    {item.type === "small-ad" ? (
                      <SmallAdCard ad={item.ad} className="h-full self-stretch" />
                    ) : null}
                    {item.type === "banner" ? (
                      <ResponsiveInlineListingBanner
                        ads={listingBannerAds}
                        index={item.index}
                        className={item.className}
                      />
                    ) : null}
                  </Fragment>
                ))}
                {listingGridSlotCount < DESKTOP_LISTING_BANNER_EVERY && listingBannerAd ? (
                  <ResponsiveInlineListingBanner ads={[listingBannerAd]} />
                ) : null}
              </div>
            </>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl bg-white px-4 text-center sm:min-h-[420px]">
              <Search size={58} className="text-slate-300" />
              <h2 className="mt-5 text-2xl font-black text-slate-900">
                {st("No Saved Vehicles Found")}
              </h2>
              <Link
                href={ROUTES.SEARCH}
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#2454ef] px-5 text-sm font-black text-white"
              >
                {st("Search Vehicles")}
              </Link>
            </div>
          )}
        </section>
      </div>

      {removeCandidate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4">
          <div className="w-full max-w-[420px] rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500">
                <AlertTriangle size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-black text-slate-950">
                  {st("Remove saved vehicle?")}
                </h2>
                <p className="mt-1 text-sm font-medium leading-6 text-slate-500">
                  {removeCandidate.title
                    ? `${removeCandidate.title} ${st("will be removed from your saved list.")}`
                    : st("This vehicle will be removed from your saved list.")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemoveCandidate(null)}
                disabled={isRemoving}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={st("Close remove confirmation")}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveCandidate(null)}
                disabled={isRemoving}
                className="h-10 rounded-lg border border-[#e3e9f2] px-4 text-sm font-bold text-slate-600 hover:border-[#cfd9e8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {st("Cancel")}
              </button>
              <button
                type="button"
                onClick={() => removeListing(removeCandidate.id)}
                disabled={isRemoving}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-500 px-4 text-sm font-bold text-white hover:bg-red-600 disabled:cursor-wait disabled:opacity-70"
              >
                {isRemoving ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {st("Remove")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
};

const SavedVehiclesPage = () => (
  <ProtectedRoute>
    <SavedVehiclesContent />
  </ProtectedRoute>
);

export default SavedVehiclesPage;
