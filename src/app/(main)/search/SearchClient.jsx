"use client";

import { useCountryRouter } from "@/hooks/useCountryRouter";
import { stripCountryPrefix } from "@/utils/countryRouting";
import LocalizedText from "@/components/i18n/LocalizedText";

/* eslint-disable @next/next/no-img-element */

import {
  AirVent,
  Armchair,
  BatteryCharging,
  Bluetooth,
  Camera,
  Car,
  Check,
  ChevronDown,
  CircleGauge,
  Fan,
  Gauge,
  Grid2X2,
  KeyRound,
  Monitor,
  Navigation,
  Power,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Smartphone,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "@/components/common/CountryLink";
import { usePathname, useSearchParams } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import {
  formatServicePrice,
  getServiceCountryCurrency,
} from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import DealerCard from "@/components/cards/DealerCard";
import MarketplaceCard from "@/components/cards/MarketplaceCard";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";

import {
  getBrandOptionsApi,
  getCategoryOptionsApi,
  getDealerProfileMasterOptionsApi,
  getFacetOptionOptionsApi,
  getListingAttributeOptionsApi,
} from "@/modules/catalog/api/catalogApi";
import {
  CATEGORY_KEYS,
  buildCategorySearchHref,
  defaultSearchCategory,
  getOptionLabel,
  getOptionValue,
  getSearchCategoryPath,
  getSearchCategory,
  isAdvertisementSearchSlug,
  listingTypeOptions,
  resolveSearchCategoryKey,
  searchCategories,
  sellerTypeOptions,
  sortCategoriesByCanonicalOrder,
} from "@/modules/search/search.config";
import { getSearchQueryFromParams, humanizeSlug, normalizeLegacySearchFilters, normalizeOptionToken, parseMultiValue, toTitleCase } from "@/modules/search/searchQuery";
import { getSearchListingGrid } from "@/modules/search/listingGrid";
import SearchSuggestions from "@/modules/search/SearchSuggestions";
import { getPublicAdvertisementsApi } from "@/modules/advertisement/api/advertisementApi";
import {
  AD_CATEGORIES,
  getIrregularSmallAdSlots,
  ListingBannerAd,
  RotatingListingBanner,
  SmallAdCard,
} from "@/modules/advertisement/components/PublicAdPlacements";
import {
  ADVERTISEMENT_FALLBACK_GROUPS,
  getAdvertisementFallbackAds,
  getAdsWithFallbacks,
} from "@/modules/advertisement/advertisementFallbacks";
import { getUiAssetUrl } from "@/utils/uiAssets";
import styles from "./SearchLayout.module.css";

const fallbackBrands = [
  { value: "mercedes", label: "Mercedes", logoText: "MB" },
  { value: "bmw", label: "BMW", logoText: "BMW" },
  { value: "toyota", label: "Toyota", logoText: "T" },
  { value: "albarth", label: "Albarth", logoText: "A" },
  { value: "acura", label: "Acura", logoText: "A" },
  { value: "aston-martin", label: "Aston Martin", logoText: "AM" },
  { value: "baic", label: "BAIC", logoText: "B" },
];
const OTHER_FILTER_OPTION = { value: "other", label: "Other", logoText: "OT" };

const BODY_TYPE_IMAGE_BASE_URL = getUiAssetUrl("ui/search/body-type");

const normalizeText = (value = "") => String(value).toLowerCase().trim();

const clampNumber = (value, fallback, min, max) => {
  if (value === undefined || value === null || value === "") return fallback;

  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.min(max, Math.max(min, number));
};

const getBrandLabel = (brand) =>
  brand?.name || brand?.label || String(brand || "");
const getBrandLogoUrl = (brand) =>
  brand?.brandLogo?.url || brand?.logoUrl || "";

const getOptionMeta = (option) => {
  const rawValue = getOptionValue(option);
  const rawLabel = getOptionLabel(option);
  const normalizedFallback = normalizeOptionToken(rawValue || rawLabel);
  const value = rawValue ? String(rawValue) : normalizedFallback;
  const label = rawLabel || humanizeSlug(value) || "Other";

  return {
    value,
    label,
    normalizedValue: normalizeOptionToken(value || getOptionLabel(option)),
    imageUrl:
      typeof option === "object"
        ? option.imageUrl ||
          option.iconUrl ||
          option.icon?.url ||
          option.image?.url ||
          option.asset?.url ||
          ""
        : "",
    colorHex:
      typeof option === "object"
        ? option.colorHex ||
          option.hexCode ||
          option.colorCode ||
          option.hex ||
          option.valueHex ||
          ""
        : "",
    count: typeof option === "object" ? option.count : undefined,
  };
};

const dedupeOptionsByValue = (options = []) => {
  const seen = new Map();

  options.forEach((option) => {
    const meta = getOptionMeta(option);
    const key = meta.normalizedValue || meta.value || meta.label;

    if (key && !seen.has(key)) {
      seen.set(key, option);
    }
  });

  return Array.from(seen.values());
};

const orderedSearchCategoryEntries = () =>
  sortCategoriesByCanonicalOrder(
    Object.entries(searchCategories).map(([key, category]) => ({
      key,
      label: category.label,
    })),
  ).map(({ key }) => [key, searchCategories[key]]);

const ATTRIBUTE_FILTER_KEY_MAP = {
  colors: "exteriorColor",
  color: "exteriorColor",
  axleType: "numberOfAxles",
  numberLength: "numberOfDigits",
  drive: "driveType",
  driveConfiguration: "driveConfiguration",
};

const getAttributeKeyForFilter = (group) =>
  ATTRIBUTE_FILTER_KEY_MAP[group.attributeKey] ||
  ATTRIBUTE_FILTER_KEY_MAP[group.key] ||
  ATTRIBUTE_FILTER_KEY_MAP[group.queryKey] ||
  group.attributeKey ||
  group.key ||
  group.queryKey;

const resolveCategoryKeyFromBackendCategory = (backendCategory) => {
  if (!backendCategory) return "";

  const categoryName = normalizeText(backendCategory.name);
  const vehicleFormType = normalizeText(backendCategory.vehicleFormType);
  const parentCategory = normalizeText(backendCategory.parentCategory);

  return (
    Object.entries(searchCategories).find(([, categoryConfig]) => {
      if (
        categoryConfig.backendParentCategory &&
        normalizeText(categoryConfig.backendParentCategory) !== parentCategory
      ) {
        return false;
      }

      return (
        categoryConfig.backendCategoryNames?.some(
          (name) => normalizeText(name) === categoryName,
        ) ||
        categoryConfig.backendVehicleFormTypes?.some(
          (formType) => normalizeText(formType) === vehicleFormType,
        )
      );
    })?.[0] || ""
  );
};

const formatRangeValue = (value, group) => {
  const number = Number(value);
  const formatted = Number.isFinite(number)
    ? number.toLocaleString("en-US", {
        useGrouping: group.useGrouping !== false,
      })
    : String(value || "");

  return `${group.valuePrefix || ""}${formatted}${group.valueSuffix || ""}`;
};

const FUEL_TYPE_IMAGE_BASE_URL = getUiAssetUrl("ui/search/fuel-type");

const fuelIconImageMap = {
  diesel: `${FUEL_TYPE_IMAGE_BASE_URL}/diesel.webp`,
  petrol: `${FUEL_TYPE_IMAGE_BASE_URL}/petrol.webp`,
  electric: `${FUEL_TYPE_IMAGE_BASE_URL}/electric.webp`,
  hybrid: `${FUEL_TYPE_IMAGE_BASE_URL}/hybrid.webp`,
  "plug-in-hybrid": `${FUEL_TYPE_IMAGE_BASE_URL}/plug-in-hybrid.webp`,
  cng: `${FUEL_TYPE_IMAGE_BASE_URL}/cng.webp`,
  lng: `${FUEL_TYPE_IMAGE_BASE_URL}/lng.webp`,
};

const resolveMappedImageUrl = (imageMap, value) => {
  if (!imageMap) return "";

  return imageMap[value] || imageMap[normalizeOptionToken(value)] || "";
};

const featureIconMap = {
  "air-conditioning": Snowflake,
  "climate-control": CircleGauge,
  "rear-ac": AirVent,
  "leather-seats": Armchair,
  "fabric-seats": Armchair,
  "power-seats": Armchair,
  "heated-seats": Armchair,
  "ventilated-seats": Fan,
  "memory-seats": Armchair,
  "keyless-entry": KeyRound,
  "push-button": Power,
  "remote-engine": Settings,
  "power-windows": Car,
  "power-door": KeyRound,
  "power-tailgate": Power,
  sunroof: Monitor,
  "panoramic-sunroof": Monitor,
  "cruise-control": Gauge,
  "adaptive-cruise-control": Gauge,
  "steering-controls": CircleGauge,
  "wireless-charger": BatteryCharging,
  "apple-carplay": Smartphone,
  "android-auto": Navigation,
  bluetooth: Bluetooth,
  "touchscreen-display": Monitor,
  "digital-cluster": CircleGauge,
  "sound-system": Volume2,
  "rear-entertainment": Radio,
  "head-up-display": Navigation,
  abs: ShieldCheck,
  "traction-control": ShieldCheck,
  "quick-shifter": Settings,
  "bluetooth-connectivity": Bluetooth,
  "gps-navigation": Navigation,
  "led-headlights": Zap,
  "usb-charging-port": BatteryCharging,
  "digital-instrument-cluster": CircleGauge,
  "heated-grips": Zap,
  "keyless-start": KeyRound,
  "riding-modes": Gauge,
  windshield: ShieldCheck,
  "crash-guards": ShieldCheck,
  "air-suspension": AirVent,
  "reverse-camera": Camera,
  "backup-camera": Camera,
  "parking-sensors": CircleGauge,
  "hydraulic-lift": Settings,
  "power-steering": CircleGauge,
  "tail-lift": Settings,
  "load-monitoring": Gauge,
  "refrigeration-unit": Snowflake,
  "gps-tracking": Navigation,
  "quick-coupler": Settings,
  "hydraulic-quick-hitch": Settings,
  "boom-float": Settings,
  "auxiliary-hydraulics": Settings,
  "rops-cabin": ShieldCheck,
  "auto-idle": Gauge,
  telematics: Monitor,
  "load-sensing": Gauge,
  "rear-camera": Camera,
};

const featureKeywordIconRules = [
  [/air|climate|cool|refrigerat|ac\b/i, Snowflake],
  [/seat|chair|grip/i, Armchair],
  [/battery|charg|electric|usb/i, BatteryCharging],
  [/bluetooth|connect|app|smartphone|carplay|android/i, Smartphone],
  [/camera|reverse|backup/i, Camera],
  [/gps|navigation|tracking|map/i, Navigation],
  [/cruise|gauge|speed|idle|mode|monitor|telematic/i, Gauge],
  [/key|lock|remote|start/i, KeyRound],
  [/power|hydraulic|lift|tail|steering/i, Power],
  [
    /safety|abs|traction|shield|guard|crash|lane|warning|pressure|rops|fops/i,
    ShieldCheck,
  ],
  [/light|led|lamp|beacon|headlight|fog/i, Zap],
  [/audio|sound|speaker|radio|entertainment/i, Volume2],
  [/sunroof|display|screen|cluster|touch/i, Monitor],
];

const resolveFeatureIcon = (value, label) => {
  const normalized = normalizeOptionToken(value || label);

  if (featureIconMap[normalized]) {
    return featureIconMap[normalized];
  }

  const text = `${label || ""} ${value || ""}`;
  return (
    featureKeywordIconRules.find(([pattern]) => pattern.test(text))?.[1] ||
    Settings
  );
};

const colorImageSlugMap = {
  burgundy: "maroon",
  ivory: "pearl-white",
  "matte-black": "black",
};

const SafeFilterImage = ({
  alt = "",
  className = "",
  fallback = null,
  src,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return fallback;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setHasError(true)}
    />
  );
};

const ColourCar = ({ imageUrl, label, value }) => {
  const labelSlug = normalizeOptionToken(label);
  const valueSlug = normalizeOptionToken(value);
  const imageSlug =
    colorImageSlugMap[labelSlug] ||
    colorImageSlugMap[valueSlug] ||
    labelSlug ||
    valueSlug;
  const s3ImageUrl = imageSlug
    ? getUiAssetUrl(`ui/search/body-color/${imageSlug}.webp`)
    : "";
  const carImageUrl =
    s3ImageUrl ||
    imageUrl ||
    (valueSlug ? getUiAssetUrl(`ui/search/body-color/${valueSlug}.webp`) : "");

  return (
    <span
      className="relative flex h-10 w-full items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <SafeFilterImage
        src={carImageUrl}
        alt=""
        className="h-10 w-full object-contain drop-shadow-sm"
      />
    </span>
  );
};

const CheckboxMark = ({ checked }) => (
  <span
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
      checked ? "border-[#2454ef] bg-[#2454ef]" : "border-[#b9c7dc] bg-white"
    }`}
  >
    {checked ? (
      <Check size={11} strokeWidth={2.2} className="text-white" />
    ) : null}
  </span>
);

const FilterSection = ({ children, defaultOpen = true, title }) => {
  const [expanded, setExpanded] = useState(null);
  const isOpen = expanded ?? defaultOpen;
  const { st } = useLanguage();

  return (
    <section className="border-b border-[#eef2f7] px-4 py-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setExpanded(!isOpen)}
        aria-expanded={isOpen}
        className="flex min-h-5 w-full items-center justify-between gap-2 text-start"
      >
        <span className="text-[14px] font-bold leading-none text-[#202938]">
          {st(title)}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-[#a5b3c7] transition ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen ? <div className="mt-4">{children}</div> : null}
    </section>
  );
};

const LookingForFilter = ({ value, onChange }) => {
  const { st } = useLanguage();
  const selectId = useId();

  return (
    <FilterSection title="You are looking for">
      <label className="sr-only" htmlFor={selectId}>
        {st("You are looking for")}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-full appearance-none rounded-[10px] border border-[#e5ebf3] bg-[#f8fafc] px-4 pr-9 text-[13px] font-semibold text-[#202938] outline-none focus:border-[#2454ef]"
        >
          {orderedSearchCategoryEntries().map(([key, category]) => (
            <option key={key} value={key}>
              {st(category.label === "Vehicles" ? "Cars" : category.label)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#98a6ba]"
        />
      </div>
    </FilterSection>
  );
};

const BrandFilter = ({ brands, isLoading, selected, onToggle }) => {
  const { st } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const normalizedSearch = normalizeText(searchTerm);
  const brandOptions = brands.length
    ? brands.map((brand) => ({
        value: brand._id || brand.id || getBrandLabel(brand),
        label: getBrandLabel(brand),
        logoUrl: getBrandLogoUrl(brand),
        logoText: getBrandLabel(brand).slice(0, 2).toUpperCase(),
      }))
    : fallbackBrands;
  const options = [...brandOptions, OTHER_FILTER_OPTION];
  const visibleOptions = normalizedSearch
    ? options.filter((option) =>
        normalizeText(option.label).includes(normalizedSearch),
      )
    : options;

  return (
    <FilterSection title="Brand">
      <div className="flex h-9 items-center gap-2 rounded-[9px] border border-[#e7edf5] bg-white px-3">
        <Search size={14} className="text-[#b4bfce]" />
        <input
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder={st("Search a brand")}
          className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-[#5d6878] outline-none placeholder:text-[#c5cfdd]"
        />
      </div>

      {isLoading ? (
        <p className="mt-3 text-xs font-medium text-[#8a97aa]">
          {st("Loading brands...")}
        </p>
      ) : null}

      <div className="scrollbar-none mt-3 max-h-[190px] space-y-3 overflow-y-auto pr-1">
        {visibleOptions.map((option) => {
          const checked = selected.includes(option.value);

          return (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#596579]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="sr-only"
              />
              <CheckboxMark checked={checked} />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f5f7fb] text-[9px] font-semibold text-[#657287]">
                {option.logoUrl ? (
                  <img
                    src={option.logoUrl}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                ) : (
                  option.logoText
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {st(option.label)}
              </span>
            </label>
          );
        })}
      </div>
    </FilterSection>
  );
};

const OptionCheckboxList = ({
  maxHeight = 220,
  options,
  selected,
  onToggle,
  iconMap,
  imageMap,
}) => {
  const { st } = useLanguage();
  const uniqueOptions = useMemo(() => dedupeOptionsByValue(options), [options]);

  return (
    <div
      className="scrollbar-none space-y-3 overflow-y-auto pr-1"
      style={{ maxHeight }}
    >
      {uniqueOptions.map((option) => {
        const {
          value,
          label,
          normalizedValue,
          count,
          imageUrl: optionImageUrl,
        } = getOptionMeta(option);
        const Icon = iconMap?.[value] || iconMap?.[normalizedValue];
        const imageUrl =
          optionImageUrl || resolveMappedImageUrl(imageMap, value);
        const checked = selected.includes(value);

        return (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#596579]"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggle(value)}
              className="sr-only"
            />
            <CheckboxMark checked={checked} />
            {imageUrl ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#f4f7fb]">
                <SafeFilterImage
                  src={imageUrl}
                  alt=""
                  className="h-5 w-5 object-contain"
                  fallback={
                    Icon ? (
                      <Icon
                        size={15}
                        strokeWidth={1.45}
                        className="text-[#2454ef]"
                      />
                    ) : (
                      <CircleGauge
                        size={15}
                        strokeWidth={1.45}
                        className="text-[#2454ef]"
                      />
                    )
                  }
                />
              </span>
            ) : Icon ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#eef4ff] text-[#2454ef]">
                <Icon size={15} strokeWidth={1.45} />
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate">{st(label)}</span>
            {count !== undefined ? (
              <span className="shrink-0 text-[12px] font-medium text-[#9aabc3]">
                {count}
              </span>
            ) : null}
          </label>
        );
      })}
    </div>
  );
};

const RangeFilter = ({ group, params, onRangeCommit }) => {
  const { st } = useLanguage();
  const minValue = clampNumber(
    params.get(group.minKey),
    group.min,
    group.min,
    group.max,
  );
  const maxValue = clampNumber(
    params.get(group.maxKey),
    group.max,
    group.min,
    group.max,
  );
  const safeMin = Math.min(minValue, maxValue);
  const safeMax = Math.max(minValue, maxValue);
  const rangeSize = Math.max(group.max - group.min, 1);

  // Local mirror of the value. This is what actually drives the UI (thumb
  // position, fill bar, labels, number inputs). It updates INSTANTLY on every
  // move, independent of how long the params round-trip through onRangeChange
  // takes. That's what removes the "moves after cursor leaves" lag — the
  // component is no longer waiting on external state to know where to draw.
  const [localMin, setLocalMin] = useState(safeMin);
  const [localMax, setLocalMax] = useState(safeMax);
  const [activeHandle, setActiveHandle] = useState(null); // 'min' | 'max' | null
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
    (
      nextMin = latestValuesRef.current.min,
      nextMax = latestValuesRef.current.max,
    ) => {
      clearCommitTimer();

      if (nextMin === safeMin && nextMax === safeMax) {
        return;
      }

      onRangeCommit(group, nextMin, nextMax);
    },
    [clearCommitTimer, group, onRangeCommit, safeMax, safeMin],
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

  // Stay in sync with external param changes (e.g. a "reset filters" button),
  // but never while the user is actively dragging — otherwise a slow prop
  // update could yank the thumb back mid-drag.
  useEffect(() => {
    if (!isInteractingRef.current) {
      setLocalMin(safeMin);
      setLocalMax(safeMax);
      latestValuesRef.current = { min: safeMin, max: safeMax };
    }
  }, [safeMin, safeMax]);

  useEffect(() => () => clearCommitTimer(), [clearCommitTimer]);

  // Whichever handle is closer to being trapped behind the other gets top
  // z-index, so both stay grabbable even when they sit on top of each other.
  // While a handle is actively being dragged, it always wins, so the drag
  // pointer never loses its target mid-gesture.
  const minPercent = ((localMin - group.min) / rangeSize) * 100;
  const maxPercent = ((localMax - group.min) / rangeSize) * 100;
  const minZ = activeHandle
    ? activeHandle === "min"
      ? 30
      : 20
    : minPercent > 50
      ? 30
      : 20;
  const maxZ = activeHandle
    ? activeHandle === "max"
      ? 30
      : 20
    : minPercent > 50
      ? 20
      : 30;

  const stepValue = (raw) => {
    const stepped = group.step
      ? Math.round((raw - group.min) / group.step) * group.step + group.min
      : raw;
    return Math.min(Math.max(stepped, group.min), group.max);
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

  // Any pointer interaction (native thumb drag OR clicking the track) marks
  // us "interacting" so the sync effect above backs off, and clears once the
  // pointer is released anywhere on the page.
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
    return stepValue(group.min + ratio * rangeSize);
  };

  // Click (or press-and-drag) anywhere on the track line: jump the nearer
  // handle there immediately, then keep following the pointer.
  const handleTrackPointerDown = (event) => {
    if (event.target.tagName === "INPUT") return; // native thumb drag already handles this
    const startValue = valueFromClientX(event.clientX);
    const target =
      Math.abs(startValue - localMin) <= Math.abs(startValue - localMax)
        ? "min"
        : "max";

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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-bold text-[#566176]">
        <span>{formatRangeValue(localMin, group)}</span>
        <span>{formatRangeValue(localMax, group)}</span>
      </div>

      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        className="relative h-6 px-1 cursor-pointer"
      >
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
          min={group.min}
          max={group.max}
          step={group.step}
          value={localMin}
          onChange={(event) => commitMin(Number(event.target.value))}
          onPointerDown={() => {
            isInteractingRef.current = true;
            setActiveHandle("min");
          }}
          aria-label={`${group.label} minimum`}
          style={{ zIndex: minZ }}
          className={thumbClasses}
        />
        <input
          type="range"
          min={group.min}
          max={group.max}
          step={group.step}
          value={localMax}
          onChange={(event) => commitMax(Number(event.target.value))}
          onPointerDown={() => {
            isInteractingRef.current = true;
            setActiveHandle("max");
          }}
          aria-label={`${group.label} maximum`}
          style={{ zIndex: maxZ }}
          className={thumbClasses}
        />
      </div>

      {group.showInputs ? (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="block rounded-lg border border-[#edf1f7] bg-white px-3 py-2 transition-colors duration-150 focus-within:border-[#5f6877]">
            <span className="block text-[11px] font-medium text-[#8a96a8]">
              {st(group.minCaption || "Minimum")}
            </span>
            <span className="mt-1 flex items-center gap-1">
              {group.valuePrefix ? (
                <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                  {group.valuePrefix.trim()}
                </span>
              ) : null}
              <input
                type="number"
                min={group.min}
                max={group.max}
                step={group.step}
                value={localMin}
                onChange={(event) => commitMin(Number(event.target.value))}
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#202938] outline-none"
              />
              {group.valueSuffix ? (
                <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                  {group.valueSuffix.trim()}
                </span>
              ) : null}
            </span>
          </label>
          <label className="block rounded-lg border border-[#edf1f7] bg-white px-3 py-2 transition-colors duration-150 focus-within:border-[#5f6877]">
            <span className="block text-[11px] font-medium text-[#8a96a8]">
              {st(group.maxCaption || "Maximum")}
            </span>
            <span className="mt-1 flex items-center gap-1">
              {group.valuePrefix ? (
                <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                  {group.valuePrefix.trim()}
                </span>
              ) : null}
              <input
                type="number"
                min={group.min}
                max={group.max}
                step={group.step}
                value={localMax}
                onChange={(event) => commitMax(Number(event.target.value))}
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#202938] outline-none"
              />
              {group.valueSuffix ? (
                <span className="shrink-0 text-xs font-medium text-[#5d6878]">
                  {group.valueSuffix.trim()}
                </span>
              ) : null}
            </span>
          </label>
        </div>
      ) : null}

      <div className="flex items-center justify-between text-[10px] font-bold text-[#8b9aaf]">
        <span>{st(group.minCaption || "Minimum")}</span>
        <span>{st(group.maxCaption || "Maximum")}</span>
      </div>
    </div>
  );
};

const BodyTypeFilter = ({ options, selected, onToggle }) => {
  const { st } = useLanguage();
  const uniqueOptions = useMemo(() => dedupeOptionsByValue(options), [options]);

  return (
    <div className="scrollbar-none grid max-h-[560px] grid-cols-2 gap-3 overflow-y-auto pr-1">
      {uniqueOptions.map((option) => {
        const {
          value,
          label,
          normalizedValue,
          imageUrl: optionImageUrl,
        } = getOptionMeta(option);
        const checked = selected.includes(value);
        const imageUrl =
          optionImageUrl ||
          `${BODY_TYPE_IMAGE_BASE_URL}/${normalizedValue || value}.webp`;

        return (
          <button
            key={value}
            type="button"
            onClick={() => onToggle(value)}
            className={`group flex h-[86px] flex-col items-center justify-center gap-1 rounded-[3px] border px-2 text-center transition ${
              checked
                ? "border-[#9bb4ff] bg-[#f4f7ff] text-[#2454ef] shadow-[0_0_0_1px_rgba(36,84,239,0.08)]"
                : "border-transparent bg-[#f8fafc] text-[#596579] hover:border-[#d9e2ef] hover:text-[#354052]"
            }`}
            title={st(label)}
          >
            <span className="flex h-9 w-full items-center justify-center">
              <SafeFilterImage
                src={imageUrl}
                alt=""
                className="h-9 w-full object-contain"
                fallback={
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#2454ef] ring-1 ring-[#e1e8f2]">
                    <Car size={19} strokeWidth={1.55} />
                  </span>
                }
              />
            </span>
            <span className="line-clamp-2 min-h-[28px] text-[13px] font-bold leading-[14px]">
              {st(label)}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const ColorFilter = ({ options, selected, onToggle }) => {
  const { st } = useLanguage();
  const uniqueOptions = useMemo(() => dedupeOptionsByValue(options), [options]);

  return (
    <div className="scrollbar-none grid max-h-[560px] grid-cols-2 gap-3 overflow-y-auto pr-1">
      {uniqueOptions.map((option) => {
        const { value, label, colorHex, imageUrl } = getOptionMeta(option);
        const checked = selected.includes(value);

        return (
          <button
            key={value}
            type="button"
            onClick={() => onToggle(value)}
            className={`flex h-[86px] flex-col items-center justify-center gap-1 rounded-[3px] border bg-[#f8fafc] px-2 text-center transition ${
              checked
                ? "border-[#9bb4ff] text-[#2454ef] shadow-[0_0_0_1px_rgba(36,84,239,0.08)]"
                : "border-transparent text-[#596579] hover:border-[#d9e2ef]"
            }`}
            title={st(label)}
          >
            <ColourCar
              colorHex={colorHex}
              imageUrl={imageUrl}
              label={label}
              value={value}
            />
            <span className="line-clamp-2 min-h-[28px] text-[13px] font-bold leading-[14px]">
              {st(label)}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const FeatureTileFilter = ({ options, selected, onToggle }) => {
  const { st } = useLanguage();
  const uniqueOptions = useMemo(() => dedupeOptionsByValue(options), [options]);

  return (
    <div className="scrollbar-none grid max-h-[1680px] grid-cols-2 gap-3 overflow-y-auto pr-1">
      {uniqueOptions.map((option) => {
        const { value, label, imageUrl } = getOptionMeta(option);
        const Icon = resolveFeatureIcon(value, label);
        const checked = selected.includes(value);

        return (
          <button
            key={value}
            type="button"
            onClick={() => onToggle(value)}
            aria-pressed={checked}
            title={st(label)}
            className={`group flex h-[88px] flex-col items-center justify-center gap-1.5 rounded-[7px] border px-2 py-2 text-center transition-all duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2454ef]/40 focus-visible:ring-offset-2 ${
              checked
                ? "border-[#9bb4ff] bg-[#f4f7ff] text-[#2454ef] shadow-[0_1px_2px_rgba(36,84,239,0.06),0_0_0_1px_rgba(36,84,239,0.08)]"
                : "border-transparent bg-[#f8fafc] text-[#3d4759] hover:border-[#d9e2ef] hover:bg-[#f1f5f9]"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                checked ? "bg-white text-[#2454ef]" : "bg-white text-[#657287]"
              } ring-1 ring-[#e1e8f2]`}
            >
              <SafeFilterImage
                src={imageUrl}
                alt=""
                className="h-5 w-5 object-contain transition-transform duration-150 group-active:scale-95"
                fallback={<Icon size={17} strokeWidth={1.55} />}
              />
            </span>
            <span className="line-clamp-2 w-full text-[11px] font-semibold leading-[13px]">
              {st(label)}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const FilterGroupRenderer = ({
  brands,
  group,
  isBrandLoading,
  params,
  selectedValues,
  onRangeCommit,
  onToggle,
}) => {
  const options = group.options || [];
  const defaultOpen =
    group.minKey === "minPrice" ||
    (group.kind === "range"
      ? params.has(group.minKey) || params.has(group.maxKey)
      : group.queryKey === "type" || selectedValues(group.queryKey).length > 0);

  if (group.kind === "dynamic-brand") {
    return (
      <BrandFilter
        brands={brands}
        isLoading={isBrandLoading}
        selected={selectedValues(group.queryKey)}
        onToggle={(value) => onToggle(group.queryKey, value)}
      />
    );
  }

  if (group.kind === "range") {
    return (
      <FilterSection title={group.label} defaultOpen={defaultOpen}>
        <RangeFilter
          group={group}
          params={params}
          onRangeCommit={onRangeCommit}
        />
      </FilterSection>
    );
  }

  if (group.kind === "body-icons") {
    return (
      <FilterSection title={group.label} defaultOpen={defaultOpen}>
        <BodyTypeFilter
          options={options}
          selected={selectedValues(group.queryKey)}
          onToggle={(value) => onToggle(group.queryKey, value)}
        />
      </FilterSection>
    );
  }

  if (group.kind === "car-colors") {
    return (
      <FilterSection title={group.label} defaultOpen={defaultOpen}>
        <ColorFilter
          options={options}
          selected={selectedValues(group.queryKey)}
          onToggle={(value) => onToggle(group.queryKey, value)}
        />
      </FilterSection>
    );
  }

  if (group.kind === "feature-icons") {
    return (
      <FilterSection title={group.label} defaultOpen={defaultOpen}>
        <FeatureTileFilter
          options={options}
          selected={selectedValues(group.queryKey)}
          onToggle={(value) => onToggle(group.queryKey, value)}
        />
      </FilterSection>
    );
  }

  return (
    <FilterSection title={group.label} defaultOpen={defaultOpen}>
      <OptionCheckboxList
        options={options}
        selected={selectedValues(group.queryKey)}
        imageMap={group.queryKey === "fuelType" ? fuelIconImageMap : null}
        onToggle={(value) => onToggle(group.queryKey, value)}
      />
    </FilterSection>
  );
};

const ResultCard = ({ currency, listing, categoryKey, imagePriority }) => {
  const { st } = useLanguage();
  const meta = getListingCardMeta(listing, categoryKey);

  return (
    <MarketplaceCard
      image={listing?.image || "/images/car1.png"}
      imageVariants={listing?.imageVariants || []}
      imagePriority={imagePriority}
      href={listing?.canonicalPath || `/listing/${listing?.id}`}
      isFeatured={listing?.isFeatured}
      isBumpedToTop={listing?.isBumpedToTop}
      title={getListingCardTitle(listing, categoryKey)}
      price={formatServicePrice(listing?.price, {
        currency,
        listingType: listing?.listingType,
        rentalPrices: listing?.rentalPrices,
      })}
      priceDetails={{
        value: listing?.price,
        currency,
        listingType: listing?.listingType,
        rentalPrices: listing?.rentalPrices,
        isNegotiable: listing?.isNegotiable ?? listing?.pricing?.isNegotiable,
      }}
      isNegotiable={listing?.isNegotiable ?? listing?.pricing?.isNegotiable}
      meta={meta}
      location={listing?.location || listing?.country || "Location not shared"}
      seller={listing?.dealer || st("Verified seller")}
      sellerId={listing?.sellerId}
      sellerType={listing?.sellerType}
      sellerVerified={
        listing?.sellerType === "dealer" || listing?.sellerType === "admin"
      }
      views={Number(listing?.views || 0).toLocaleString("en-US")}
      publishedAt={listing?.publishedAt}
      listingId={listing?.id}
      isSaved={listing?.isSaved}
      className="rounded-lg"
    />
  );
};

const advertisementPlacementOptions = [
  { value: AD_CATEGORIES.HOME_PAGE_BANNER, label: "Home Page Banner" },
  { value: AD_CATEGORIES.LISTING_BANNER, label: "Listing Page Banner" },
  { value: AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE, label: "Small Ad Space" },
];

const AdvertisementResultCard = ({ ad, className = "" }) => {
  if (
    ad.category === AD_CATEGORIES.LISTING_BANNER ||
    ad.category === AD_CATEGORIES.HOME_PAGE_BANNER
  ) {
    return <ListingBannerAd ad={ad} className={className} disableRedirect />;
  }

  if (ad.category === AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE) {
    return (
      <SmallAdCard
        ad={ad}
        className={`mx-auto min-h-[260px] w-full ${className}`}
        disableRedirect
      />
    );
  }

  return null;
};

const AdvertisementResultsGrid = ({ ads = [] }) => {
  const homeAds = ads.filter(
    (ad) => ad.category === AD_CATEGORIES.HOME_PAGE_BANNER,
  );
  const listingAds = ads.filter(
    (ad) => ad.category === AD_CATEGORIES.LISTING_BANNER,
  );
  const smallAds = ads.filter(
    (ad) => ad.category === AD_CATEGORIES.SMALL_ADVERTISEMENT_SPACE,
  );

  return (
    <div className="mt-4 space-y-5">
      {homeAds.map((ad) => (
        <AdvertisementResultCard
          key={ad._id || ad.advertisementId}
          ad={ad}
          className="rounded-lg"
        />
      ))}

      {listingAds.length ? (
        <div className="grid gap-4">
          {listingAds.map((ad) => (
            <AdvertisementResultCard
              key={ad._id || ad.advertisementId}
              ad={ad}
              className="rounded-lg"
            />
          ))}
        </div>
      ) : null}

      {smallAds.length ? (
        <div className="grid grid-cols-2 items-stretch gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {smallAds.map((ad) => (
            <AdvertisementResultCard
              key={ad._id || ad.advertisementId}
              ad={ad}
              className="h-full max-w-none"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const TOP_LISTING_BANNER_ROTATION_MS = 15000;

const ResponsiveSmallAdCard = ({ ad, className }) => {
  const containerRef = useRef(null);
  const [visibleAdId, setVisibleAdId] = useState(null);
  const adId = ad?._id;

  useEffect(() => {
    if (!className || !adId) return undefined;

    // A card hidden by its breakpoint should not record an impression.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width) return;
      setVisibleAdId(adId);
      observer.disconnect();
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [adId, className]);

  return (
    <div ref={containerRef} className={className}>
      <SmallAdCard ad={ad} trackView={!className || visibleAdId === adId} />
    </div>
  );
};

const ResponsiveInlineListingBanner = ({
  ads = [],
  index = 0,
  className = "",
}) => {
  if (!ads.length) return null;

  return (
    <ListingBannerAd
      ad={ads[index % ads.length]}
      className={`col-span-full ${className}`}
      imageLoading="lazy"
    />
  );
};

const SelectedChips = ({ chips, onClear, onRemove }) => (
  <div className="mt-4 flex min-h-9 flex-wrap items-center gap-3">
    {chips.length ? (
      <button
        type="button"
        onClick={onClear}
        className="h-8 shrink-0 text-[13px] font-semibold text-[#ef4444] hover:text-[#dc2626]"
      >
        <LocalizedText>{"Clear all"}</LocalizedText>
      </button>
    ) : null}
    {chips.map((chip) => (
      <button
        key={`${chip.type || "value"}-${chip.key}-${chip.value}`}
        type="button"
        onClick={() => onRemove(chip)}
        className="inline-flex min-h-8 max-w-full items-center gap-2 rounded-full border border-[#e3e9f2] bg-white px-3.5 py-1.5 text-left text-[12px] font-medium leading-5 text-[#465366] shadow-sm"
      >
        <span className="min-w-0 truncate">
          <LocalizedText>{chip.label}</LocalizedText>
        </span>
        <X size={15} className="shrink-0 text-[#ef4444]" />
      </button>
    ))}
  </div>
);

const SearchContent = ({ result, homeHref, categoryLabel, heading, pagination }) => {
  const router = useCountryRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedCountry } = useLocation();
  const { language, st } = useLanguage();
  const params = useMemo(
    () => {
      const nextParams = new URLSearchParams(searchParams.toString());
      ["model", "variant", "modelName", "variantName"].forEach((key) =>
        nextParams.delete(key),
      );
      return nextParams;
    },
    [searchParams],
  );
  const pathCategorySlug = stripCountryPrefix(pathname)?.split("/").filter(Boolean)[1] || "";
  const pathCategoryKey = resolveSearchCategoryKey(pathCategorySlug);
  const categoryKey = getSearchCategory(
    pathCategoryKey || params.get("category"),
  );
  const categoryIdFromUrl = params.get("categoryId") || "";
  const config = searchCategories[categoryKey];
  const isDealerSearch = categoryKey === CATEGORY_KEYS.DEALERS;
  const dealerSearchTab =
    isDealerSearch &&
    (isAdvertisementSearchSlug(pathCategorySlug) ||
      params.get("tab") === "advertisements")
      ? "advertisements"
      : "dealers";
  const isAdvertisementSearch =
    isDealerSearch && dealerSearchTab === "advertisements";
  const [brands, setBrands] = useState([]);
  const [businessCategoryOptions, setBusinessCategoryOptions] = useState([]);
  const [dynamicTypeOptions, setDynamicTypeOptions] = useState([]);
  const [listingAttributes, setListingAttributes] = useState([]);
  const [isBrandLoading, setIsBrandLoading] = useState(false);
  const filterDialogRef = useRef(null);
  const filterDialogTitleId = useId();
  const filterTriggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const [searchInput, setSearchInput] = useState(() =>
    getSearchQueryFromParams(params),
  );
  const [isSearchSuggestionsOpen, setIsSearchSuggestionsOpen] = useState(false);
  const [adPlacements, setAdPlacements] = useState({
    small: [],
    listing: [],
  });
  const [activeTopListingAdIndex, setActiveTopListingAdIndex] = useState(0);
  const searchParamValue = getSearchQueryFromParams(params);
  const selectedCountryIso = selectedCountry?.iso2 || "";
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);

  useEffect(() => {
    if (isDealerSearch) {
      return;
    }

    let isActive = true;

    const loadTypeOptions = async () => {
      try {
        const options = await getFacetOptionOptionsApi({
          categoryKey,
          facetKey: "type",
          status: "ACTIVE",
          language,
        });

        if (!isActive) {
          return;
        }

        setDynamicTypeOptions(
          (options || []).map((option) => ({
            label: option.label,
            value: option.value,
          })),
        );
      } catch {
        if (isActive) {
          setDynamicTypeOptions([]);
        }
      }
    };

    loadTypeOptions();

    return () => {
      isActive = false;
    };
  }, [categoryKey, isDealerSearch, language]);

  useEffect(() => {
    if (!isDealerSearch) {
      return undefined;
    }

    let isActive = true;

    const loadBusinessCategories = async () => {
      try {
        const options = await getDealerProfileMasterOptionsApi({
          key: "businessCategory",
          isActive: true,
          language,
        });

        if (!isActive) return;
        setBusinessCategoryOptions(options || []);
      } catch {
        if (isActive) setBusinessCategoryOptions([]);
      }
    };

    loadBusinessCategories();

    return () => {
      isActive = false;
    };
  }, [isDealerSearch, language]);

  const updateParams = useCallback(
    (mutator) => {
      const nextParams = new URLSearchParams(params.toString());
      mutator(nextParams);
      nextParams.delete("page");
      nextParams.delete("category");
      nextParams.delete("tab");
      const query = nextParams.toString();
      const nextPath = getSearchCategoryPath(categoryKey, {
        tab: dealerSearchTab,
      });
      router.replace(query ? `${nextPath}?${query}` : nextPath, {
        scroll: false,
      });
    },
    [categoryKey, dealerSearchTab, params, router],
  );

  const selectedValues = (key) => parseMultiValue(params.get(key));

  const toggleMultiValue = (key, value) => {
    updateParams((nextParams) => {
      const values = parseMultiValue(nextParams.get(key));
      const nextValues = values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value];

      if (nextValues.length) {
        nextParams.set(key, nextValues.join(","));
      } else {
        nextParams.delete(key);
      }
    });
  };

  const setRangeParams = useCallback(
    (group, minValue, maxValue) => {
      updateParams((nextParams) => {
        if (
          minValue === "" ||
          minValue === null ||
          Number(minValue) === Number(group.min)
        ) {
          nextParams.delete(group.minKey);
        } else {
          nextParams.set(group.minKey, String(minValue));
        }

        if (
          maxValue === "" ||
          maxValue === null ||
          Number(maxValue) === Number(group.max)
        ) {
          nextParams.delete(group.maxKey);
        } else {
          nextParams.set(group.maxKey, String(maxValue));
        }
      });
    },
    [updateParams],
  );

  const clearFilters = () => {
    router.replace(
      getSearchCategoryPath(categoryKey, { tab: dealerSearchTab }),
      { scroll: false },
    );
  };

  const handleCategoryChange = (nextCategory) => {
    router.replace(getSearchCategoryPath(nextCategory, { tab: "dealers" }), {
      scroll: false,
    });
  };

  const handleDealerSearchTabChange = (nextTab) => {
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("category");
    nextParams.delete("tab");
    nextParams.delete("page");
    nextParams.delete("businessCategory");
    nextParams.delete("businessCategoryCode");
    nextParams.delete("adPlacement");

    const query = nextParams.toString();
    const nextPath = getSearchCategoryPath(CATEGORY_KEYS.DEALERS, {
      tab: nextTab,
    });

    router.replace(query ? `${nextPath}?${query}` : nextPath, {
      scroll: false,
    });
  };

  const suggestionCategories = useMemo(
    () =>
      orderedSearchCategoryEntries().map(([value, item]) => ({
        value,
        label: item.label,
      })),
    [],
  );

  const handleSuggestionSelect = (suggestion) => {
    setIsSearchSuggestionsOpen(false);
    setSearchInput(suggestion.value || "");
    if (suggestion.category) {
      router.replace(
        buildCategorySearchHref(
          suggestion.category,
          suggestion.value ? { q: suggestion.value } : {},
        ),
        { scroll: false },
      );
      return;
    }

    updateParams((nextParams) => {
      if (suggestion.value) {
        nextParams.set("q", suggestion.value);
      } else {
        nextParams.delete("q");
      }
    });
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearchInput(searchParamValue);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [searchParamValue]);

  useEffect(() => {
    const nextSearch = searchInput.trim();
    const currentSearch = searchParamValue.trim();

    if (nextSearch === currentSearch) return undefined;

    const timeoutId = window.setTimeout(() => {
      updateParams((nextParams) => {
        if (nextSearch) {
          nextParams.set("q", nextSearch);
        } else {
          nextParams.delete("q");
        }
      });
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput, searchParamValue, updateParams]);

  const removeChip = (chip) => {
    if (chip.type === "range") {
      updateParams((nextParams) => {
        nextParams.delete(chip.minKey);
        nextParams.delete(chip.maxKey);
      });
      return;
    }

    toggleMultiValue(chip.key, chip.value);
  };

  useEffect(() => {
    const nextParams = new URLSearchParams(searchParams.toString());
    let didChange = false;
    const queryCategoryKey = resolveSearchCategoryKey(
      nextParams.get("category"),
    );
    const normalizedCategory =
      queryCategoryKey || pathCategoryKey || defaultSearchCategory;
    const isAdvertisementPath = isAdvertisementSearchSlug(pathCategorySlug);

    if (nextParams.has("category")) {
      nextParams.delete("category");
      didChange = true;
    }

    if (nextParams.has("tab")) {
      nextParams.delete("tab");
      didChange = true;
    }

    const normalizedFilters = normalizeLegacySearchFilters(nextParams, normalizedCategory);

    if (didChange || normalizedFilters) {
      const nextPath = getSearchCategoryPath(normalizedCategory, {
        tab:
          isAdvertisementPath || searchParams.get("tab") === "advertisements"
            ? "advertisements"
            : undefined,
      });
      const query = nextParams.toString();

      router.replace(query ? `${nextPath}?${query}` : nextPath, {
        scroll: false,
      });
    }
  }, [pathCategoryKey, pathCategorySlug, router, searchParams]);

  useEffect(() => {
    let isActive = true;

    const normalizeBrandRoute = async () => {
      const brandName = params.get("brandName") || "";
      const brandId = params.get("brand") || "";
      const currentCategoryId = params.get("categoryId") || "";

      if (!brandName && !currentCategoryId) {
        return;
      }

      try {
        const nextParams = new URLSearchParams(params.toString());
        let nextCategoryId = currentCategoryId;
        let didChange = false;

        if (brandName && !brandId) {
          const brandOptions = await getBrandOptionsApi({
            status: "ACTIVE",
            language,
          });
          if (!isActive) return;

          const matchedBrand = brandOptions.find(
            (brand) =>
              normalizeText(getBrandLabel(brand)) === normalizeText(brandName),
          );

          if (matchedBrand?._id) {
            nextParams.set("brand", matchedBrand._id);
            nextCategoryId =
              typeof matchedBrand.category === "string"
                ? matchedBrand.category
                : matchedBrand.category?._id || nextCategoryId;
            didChange = true;
          }
        }

        if (nextCategoryId) {
          const categoryOptions = await getCategoryOptionsApi({
            status: "ACTIVE",
            language,
          });
          if (!isActive) return;

          const backendCategory = categoryOptions.find(
            (category) => String(category._id) === String(nextCategoryId),
          );
          const resolvedCategoryKey =
            resolveCategoryKeyFromBackendCategory(backendCategory);

          if (resolvedCategoryKey && resolvedCategoryKey === categoryKey) {
            nextParams.set("categoryId", nextCategoryId);
          } else if (currentCategoryId) {
            nextParams.delete("categoryId");
            didChange = true;
          }
        }

        if (didChange) {
          nextParams.delete("category");
          nextParams.delete("tab");
          const nextPath = getSearchCategoryPath(categoryKey, {
            tab: dealerSearchTab,
          });
          const query = nextParams.toString();

          router.replace(query ? `${nextPath}?${query}` : nextPath, {
            scroll: false,
          });
        }
      } catch {
        // Keep the current URL usable even if catalog metadata cannot be resolved.
      }
    };

    normalizeBrandRoute();

    return () => {
      isActive = false;
    };
  }, [categoryKey, dealerSearchTab, language, params, router]);

  useEffect(() => {
    let isActive = true;

    const loadBrands = async () => {
      if (isDealerSearch) {
        setBrands([]);
        setListingAttributes([]);
        setIsBrandLoading(false);
        return;
      }

      setIsBrandLoading(true);

      try {
        const categoryOptions = await getCategoryOptionsApi({
          parentCategory: config.backendParentCategory,
          status: "ACTIVE",
          language,
        });
        let backendCategory = null;

        if (categoryIdFromUrl) {
          const categoryFromUrl = categoryOptions.find(
            (category) => String(category._id) === String(categoryIdFromUrl),
          );
          const resolvedCategoryKey =
            resolveCategoryKeyFromBackendCategory(categoryFromUrl);

          if (resolvedCategoryKey === categoryKey) {
            backendCategory = categoryFromUrl;
          }
        }

        if (!backendCategory) {
          backendCategory = categoryOptions.find(
            (category) =>
              config.backendCategoryNames.some(
                (name) => normalizeText(name) === normalizeText(category.name),
              ) ||
              config.backendVehicleFormTypes?.some(
                (formType) =>
                  normalizeText(formType) ===
                  normalizeText(category.vehicleFormType),
              ),
          );
        }

        const [brandOptions, attributeOptions] = backendCategory
          ? await Promise.all([
              getBrandOptionsApi({
                category: backendCategory._id,
                status: "ACTIVE",
                language,
              }),
              getListingAttributeOptionsApi({
                categoryId: backendCategory._id,
                isActive: true,
                language,
              }),
            ])
          : [[], []];

        if (!isActive) return;

        setBrands(brandOptions);
        setListingAttributes(attributeOptions || []);
      } catch {
        if (!isActive) return;
        setBrands([]);
        setListingAttributes([]);
      } finally {
        if (isActive) setIsBrandLoading(false);
      }
    };

    loadBrands();

    return () => {
      isActive = false;
    };
  }, [
    categoryIdFromUrl,
    categoryKey,
    config.backendCategoryNames,
    config.backendParentCategory,
    config.backendVehicleFormTypes,
    isDealerSearch,
    language,
  ]);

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
  }, [categoryKey, language, selectedCountryIso]);

  useEffect(() => {
    const totalTopListingAds = adPlacements.listing.length
      ? Math.min(adPlacements.listing.length, 4)
      : getAdvertisementFallbackAds(
          ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER,
        ).length;

    if (totalTopListingAds <= 1) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveTopListingAdIndex((index) => (index + 1) % totalTopListingAds);
    }, TOP_LISTING_BANNER_ROTATION_MS);

    return () => window.clearInterval(intervalId);
  }, [adPlacements.listing.length]);

  const results = result.items;
  // Both dealer and advertisement tabs keep the sidebar as their results change.
  const hasFilterSidebar = isDealerSearch || results.length >= 8;
  const totalResults = result.pagination.totalItems;
  const listingBannerAds = adPlacements.listing.length
    ? adPlacements.listing.slice(0, 4)
    : getAdvertisementFallbackAds(ADVERTISEMENT_FALLBACK_GROUPS.LISTING_BANNER);
  const smallAds = getAdsWithFallbacks(
    adPlacements.small,
    ADVERTISEMENT_FALLBACK_GROUPS.SMALL_ADVERTISEMENT_SPACE,
    8,
  );
  const listingBannerAd = listingBannerAds[0] || null;
  const listingCount = isDealerSearch ? 0 : results.length;
  const { items: listingGridItems, hasDesktopBanner } = getSearchListingGrid(
    listingCount,
    smallAds.length ? getIrregularSmallAdSlots(listingCount) : undefined,
  );
  const filterGroups = useMemo(() => {
    if (isDealerSearch) {
      const dealerBusinessOptions = businessCategoryOptions.map((option) => ({
        value: option.label,
        label: option.label,
      }));
      const advertisementBusinessOptions = businessCategoryOptions.map(
        (option) => ({
          value: option.value,
          label: option.label,
        }),
      );

      return isAdvertisementSearch
        ? [
            {
              key: "businessCategoryCode",
              label: "Business Category",
              kind: "multi",
              queryKey: "businessCategoryCode",
              options: advertisementBusinessOptions,
            },
            {
              key: "adPlacement",
              label: "Placement",
              kind: "multi",
              queryKey: "adPlacement",
              options: advertisementPlacementOptions,
            },
          ]
        : [
            {
              key: "businessCategory",
              label: "Business Category",
              kind: "multi",
              queryKey: "businessCategory",
              options: dealerBusinessOptions,
            },
          ];
    }

    return config.filterGroups.map((group) => {
      const attributeOptionsByKey = new Map(
        (listingAttributes || []).map((attribute) => [
          attribute.key,
          attribute.options || [],
        ]),
      );

      if (group.queryKey === "type") {
        return {
          ...group,
          kind: categoryKey === "cars" ? "body-icons" : "multi",
          options: dynamicTypeOptions.length
            ? dynamicTypeOptions
            : config.typeOptions,
        };
      }

      if (group.kind === "swatch" || group.key === "colors") {
        const options = attributeOptionsByKey.get(
          getAttributeKeyForFilter(group),
        );
        return {
          ...group,
          kind: "car-colors",
          // Listings store color names, while catalog swatches use hex values.
          options: options?.length
            ? options.map((option) => ({
                ...option,
                value: normalizeOptionToken(option.label),
              }))
            : group.options,
        };
      }

      if (group.key === "features") {
        if (categoryKey === CATEGORY_KEYS.SPECIAL_NUMBER) {
          return { ...group, kind: "feature-icons", options: group.options };
        }

        const options = attributeOptionsByKey.get(
          getAttributeKeyForFilter(group),
        );
        return {
          ...group,
          kind: "feature-icons",
          options: options?.length ? options : group.options,
        };
      }

      if (
        group.kind === "range" &&
        (group.key === "budget" || group.key === "price")
      ) {
        return {
          ...group,
          label: group.label?.replace(/\bBHD\b/g, selectedCurrency),
          valuePrefix: `${selectedCurrency} `,
        };
      }

      if (group.kind !== "range" && group.kind !== "dynamic-brand") {
        const options = attributeOptionsByKey.get(
          getAttributeKeyForFilter(group),
        );
        if (options?.length) {
          return { ...group, options };
        }
      }

      return group;
    });
  }, [
    businessCategoryOptions,
    categoryKey,
    config.filterGroups,
    config.typeOptions,
    dynamicTypeOptions,
    isAdvertisementSearch,
    isDealerSearch,
    listingAttributes,
    selectedCurrency,
  ]);

  const optionLabelMaps = useMemo(() => {
    const maps = new Map();
    const brandIdFromUrl = params.get("brand");
    const brandNameFromUrl = params.get("brandName");
    const brandOptions = brands.length
      ? brands.map((brand) => ({
          value: brand._id || brand.id || getBrandLabel(brand),
          label: getBrandLabel(brand),
        }))
      : fallbackBrands;
    const brandLabelMap = new Map(
      brandOptions.map((option) => [option.value, option.label]),
    );

    if (
      brandIdFromUrl &&
      brandNameFromUrl &&
      !brandLabelMap.has(brandIdFromUrl)
    ) {
      brandLabelMap.set(brandIdFromUrl, brandNameFromUrl);
    }

    maps.set("brand", brandLabelMap);
    maps.set(
      "listingType",
      new Map(listingTypeOptions.map((option) => [option.value, option.label])),
    );
    maps.set(
      "sellerType",
      new Map(sellerTypeOptions.map((option) => [option.value, option.label])),
    );

    filterGroups.forEach((group) => {
      if (group.queryKey && group.options) {
        maps.set(
          group.queryKey,
          new Map(
            group.options.map((option) => {
              const { value, label } = getOptionMeta(option);
              return [value, label];
            }),
          ),
        );
      }
    });

    return maps;
  }, [brands, filterGroups, params]);

  const selectedChips = useMemo(() => {
    const chips = [];
    const rangeKeys = new Set();

    filterGroups
      .filter((group) => group.kind === "range")
      .forEach((group) => {
        rangeKeys.add(group.minKey);
        rangeKeys.add(group.maxKey);

        const hasMin = params.has(group.minKey);
        const hasMax = params.has(group.maxKey);

        if (!hasMin && !hasMax) return;

        const minValue = clampNumber(
          params.get(group.minKey),
          group.min,
          group.min,
          group.max,
        );
        const maxValue = clampNumber(
          params.get(group.maxKey),
          group.max,
          group.min,
          group.max,
        );
        const label =
          group.chipLabel ||
          (group.key === "budget" ? "Price Range" : group.label);

        chips.push({
          type: "range",
          key: group.key,
          value: `${group.minKey}-${group.maxKey}`,
          minKey: group.minKey,
          maxKey: group.maxKey,
          label: `${st(label)}: ${formatRangeValue(Math.min(minValue, maxValue), group)} - ${formatRangeValue(Math.max(minValue, maxValue), group)}`,
        });
      });

    Array.from(params.entries()).forEach(([key, value]) => {
      if (
        [
          "category",
          "categoryId",
          "tab",
          "page",
          "q",
          "keyword",
          "listing",
          "dealer",
          "brandName",
          "modelName",
          "variantName",
          "facet",
          "value",
        ].includes(key) ||
        rangeKeys.has(key)
      )
        return;
      const values = parseMultiValue(value);
      const labels = optionLabelMaps.get(key);

      values.forEach((item) => {
        if (!item || item === "all" || item === "relevance") return;
        if (
          key === "brand" &&
          !labels?.has(item) &&
          item !== OTHER_FILTER_OPTION.value
        )
          return;
        chips.push({
          key,
          value: item,
          label: st(labels?.get(item) || toTitleCase(item)),
        });
      });
    });

    return chips;
  }, [filterGroups, optionLabelMaps, params, st]);

  const activeFilterCount =
    selectedChips.length + (getSearchQueryFromParams(params) ? 1 : 0);

  const filterFields = (
    <>
      <LookingForFilter value={categoryKey} onChange={handleCategoryChange} />

      {filterGroups.map((group) => (
        <FilterGroupRenderer
          key={group.key}
          brands={brands}
          group={group}
          isBrandLoading={isBrandLoading}
          params={params}
          selectedValues={selectedValues}
          onRangeCommit={setRangeParams}
          onToggle={toggleMultiValue}
        />
      ))}

      {!isDealerSearch ? (
        <FilterSection title="Seller Type" defaultOpen={params.has("sellerType")}>
          <OptionCheckboxList
            options={sellerTypeOptions}
            selected={selectedValues("sellerType")}
            onToggle={(value) => toggleMultiValue("sellerType", value)}
          />
        </FilterSection>
      ) : null}
    </>
  );

  const clearFiltersButton = (
    <button
      type="button"
      onClick={clearFilters}
      className="min-h-10 w-full rounded-lg border border-[#e7edf5] bg-white px-2 text-sm font-semibold text-[#65738a] transition hover:border-[#2454ef] hover:text-[#2454ef]"
    >
      {st("Clear all filters")}
    </button>
  );

  return (
    <div className={styles.layout} data-search-results>
      <div className="site-container py-4">
        <div className={hasFilterSidebar ? styles.grid : undefined}>
          {hasFilterSidebar ? (
            <div className={styles.sidebar}>
              <div className={styles.sidebarTrack}>
                <aside className={`${styles.sidebarPanel} rounded-[10px] border border-[#e5ebf3] bg-white`}>
                  <div className="flex min-h-12 shrink-0 items-center gap-2 border-b border-[#eef2f7] px-4">
                    <SlidersHorizontal size={16} className="text-[#2454ef]" />
                    <h2 className="text-[15px] font-bold text-[#202938]">{st("Filters")}</h2>
                  </div>
                  <div className="min-h-0 overflow-y-auto [scrollbar-width:thin]">
                    {filterFields}
                  </div>
                  <div className="shrink-0 border-t border-[#eef2f7] px-3 py-2">
                    {clearFiltersButton}
                  </div>
                </aside>
              </div>
            </div>
          ) : null}

          <div className="min-w-0">
            <nav aria-label={st("Breadcrumbs")} className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#526174]">
              <Link href={homeHref} className="shrink-0 hover:underline">{st("Home")}</Link>
              <span aria-hidden="true" className="text-[#c3cad5]">&gt;</span>
              <span aria-current="page" className="min-w-0 truncate">
                {categoryLabel || st("Search Results")}
              </span>
            </nav>
            {heading && <h1 className="mb-3 text-xl font-bold text-[#202938] sm:text-2xl">{heading}</h1>}
            <div className="flex flex-col gap-3">
              <div className="relative flex min-h-11 items-center gap-2 rounded-xl border border-[#e1e8f2] bg-white px-3 py-1.5 shadow-sm sm:px-4">
                <Search size={17} className="shrink-0 text-[#9ba9bd]" />
                <input
                  ref={searchInputRef}
                  value={searchInput}
                  onChange={(event) => {
                    setSearchInput(event.target.value);
                    setIsSearchSuggestionsOpen(true);
                  }}
                  onFocus={() => {
                    if (
                      searchInput.trim() &&
                      searchInput.trim() !== searchParamValue.trim()
                    ) {
                      setIsSearchSuggestionsOpen(true);
                    }
                  }}
                  onBlur={() => {
                    window.setTimeout(
                      () => setIsSearchSuggestionsOpen(false),
                      120,
                    );
                  }}
                  placeholder={st(config.searchPlaceholder)}
                  className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#344052] outline-none placeholder:text-[#aeb9ca]"
                />
                <button
                  ref={filterTriggerRef}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => filterDialogRef.current.showModal()}
                  className={`${styles.drawerTrigger} inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#e1e8f2] bg-[#f7f9fc] px-2.5 text-[12px] font-semibold text-[#344052]`}
                >
                  <SlidersHorizontal size={17} />
                  {st("Filters")}
                  {activeFilterCount ? (
                    <span className="rounded-full bg-[#2454ef] px-2 py-0.5 text-[10px] text-white">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>
                <SearchSuggestions
                  query={searchInput}
                  categories={suggestionCategories}
                  isOpen={isSearchSuggestionsOpen}
                  onSelect={handleSuggestionSelect}
                />
              </div>

              {!isDealerSearch ? (
                <RotatingListingBanner
                  ads={listingBannerAds}
                  activeIndex={activeTopListingAdIndex}
                  imagePriority
                />
              ) : null}

              {selectedChips.length ? (
                <SelectedChips
                  chips={selectedChips}
                  onClear={clearFilters}
                  onRemove={removeChip}
                />
              ) : null}

              {isDealerSearch ? (
                <div className="flex w-full max-w-full rounded-xl border border-[#dfe7f2] bg-white p-1 shadow-sm sm:inline-flex sm:w-fit">
                  {[
                    { key: "dealers", label: "Showrooms & Dealers" },
                    { key: "advertisements", label: "Advertisements" },
                  ].map((tab) => {
                    const active = dealerSearchTab === tab.key;

                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleDealerSearchTabChange(tab.key)}
                        className={`h-8 min-w-0 flex-1 whitespace-nowrap rounded-lg px-2 !text-[11px] font-black transition md:h-9 md:flex-none md:px-4 md:!text-[13px] ${
                          active
                            ? "bg-[#2454ef] text-white shadow-sm"
                            : "text-[#65738a] hover:bg-[#f5f7fb] hover:text-[#202938]"
                        }`}
                      >
                        {st(tab.label)}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="mt-4">
              <h2 className="text-[15px] font-semibold leading-none text-[#202938]">
                {`${st(
                  isAdvertisementSearch
                    ? "Available advertisements"
                    : isDealerSearch
                      ? "Available dealers"
                      : "Available results",
                )} (${totalResults.toLocaleString("en-US")})`}
              </h2>
            </div>

            {results.length ? (
              isAdvertisementSearch ? (
                <AdvertisementResultsGrid ads={results} />
              ) : (
                <div className="mt-4 grid grid-cols-2 items-stretch gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {isDealerSearch
                    ? results.map((dealer) => (
                        <DealerCard key={dealer.id} dealer={dealer} />
                      ))
                    : listingGridItems.map((item) => (
                        <Fragment key={item.type === "listing" ? results[item.index]?.id || item.key : item.key}>
                          {item.type === "listing" ? (
                            <ResultCard
                              currency={selectedCurrency}
                              listing={results[item.index]}
                              categoryKey={categoryKey}
                              imagePriority={item.index === 0}
                            />
                          ) : null}
                          {item.type === "small-ad" ? (
                            <ResponsiveSmallAdCard
                              ad={smallAds[item.index % smallAds.length]}
                              className={item.className}
                            />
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
                  {!isDealerSearch &&
                  !hasDesktopBanner &&
                  listingBannerAd ? (
                    <ListingBannerAd
                      ad={listingBannerAd}
                      className="col-span-full"
                      imageLoading="lazy"
                    />
                  ) : null}
                </div>
              )
            ) : (
              <div className="mt-5 rounded-xl border border-[#e6ecf4] bg-white px-6 py-16 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#edf3ff] text-[#2454ef]">
                  <Grid2X2 size={24} />
                </div>
                <h2 className="mt-5 text-lg font-semibold text-[#202938]">
                  {st(config.emptyTitle)}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-[#7d899b]">
                  {isDealerSearch
                    ? isAdvertisementSearch
                      ? st(
                          "Try another business category, placement, or search keyword.",
                        )
                      : st(
                          "Try searching another showroom, dealer, city, or country.",
                        )
                    : st(
                        "Try removing a filter or widening your price, year, mileage, or type choices.",
                      )}
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 h-11 rounded-xl bg-[#2454ef] px-6 text-sm font-black text-white"
                >
                  {st("Reset Search")}
                </button>
              </div>
            )}
            {pagination}
          </div>
        </div>
      </div>

      <dialog
        ref={filterDialogRef}
        aria-labelledby={filterDialogTitleId}
        data-search-filter-drawer
        className={styles.drawer}
        onClose={() => {
          if (filterTriggerRef.current?.getClientRects().length === 0) {
            searchInputRef.current?.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="flex h-full flex-col bg-white">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e1e8f2] px-4 py-3">
            <h2 id={filterDialogTitleId} className="flex items-center gap-2 font-semibold text-[#202938]">
              <SlidersHorizontal size={18} className="text-[#2454ef]" />
              {st("Search Filters")}
            </h2>
            <button
              type="button"
              onClick={() => filterDialogRef.current.close()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e1e8f2] text-[#65738a]"
              aria-label={st("Close filters")}
            >
              <X size={18} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            {filterFields}
          </div>
          <div className="grid shrink-0 grid-cols-2 items-stretch gap-2 border-t border-[#e1e8f2] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {clearFiltersButton}
            <button
              type="button"
              onClick={() => filterDialogRef.current.close()}
              className="min-h-10 w-full rounded-lg bg-[#2454ef] px-2 text-sm font-semibold text-white"
            >
              {st("Show")} {totalResults} {st("Results")}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};

export default SearchContent;
