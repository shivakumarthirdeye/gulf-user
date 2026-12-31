// src/app/(main)/compare/page.js
"use client";
import { formatDaysAgo } from "@/i18n/formatters";
import LocalizedText from "@/components/i18n/LocalizedText";


import {
  BadgeCheck,
  BarChart3,
  Check,
  ChevronRight,
  Clock,
   Eye, 
  Loader2,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useMemo,useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import ShareModal from "@/components/common/ShareModal";
import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import SaveVehicleButton from "@/modules/savedVehicles/components/SaveVehicleButton";
import { comparePublicListingsApi } from "@/modules/vehicleListing/api/vehicleListingApi";
import {
  clearCompareItems,
  getCompareItems,
  removeCompareItem,
  saveCompareItems,
} from "@/modules/compare/compareStorage";
import { buildCategorySearchHref, CATEGORY_KEYS } from "@/modules/search/search.config";
import { buildListingPath } from "@/utils/seoSlug";
import { listingHref } from "@/utils/countryRouting";

const parseIds = (value = "") =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const getCompareSearchCategoryKey = (category = {}) => {
  const formType = String(category.vehicleFormType || "").toUpperCase();
  const name = String(category.name || category.categoryName || "").toLowerCase();

  if (formType === "SPECIAL_NUMBER" || name.includes("number")) {
    return CATEGORY_KEYS.SPECIAL_NUMBER;
  }

  if (formType === "CARAVAN" || name.includes("caravan") || name.includes("carvaan")) {
    return CATEGORY_KEYS.CARAVAN;
  }

  if (formType === "BUGGY" || name.includes("buggy")) return CATEGORY_KEYS.BUGGY;
  if (formType.includes("HEAVY") || name.includes("equipment")) return CATEGORY_KEYS.HEAVY;
  if (formType.includes("MOTOR") || name.includes("motorcycle") || name.includes("motercycle")) {
    return CATEGORY_KEYS.BIKES;
  }
  if (formType.includes("COMMERCIAL") || name.includes("commercial")) {
    return CATEGORY_KEYS.COMMERCIAL;
  }

  return CATEGORY_KEYS.CARS;
};

const getRelativeDate = (value, language = "en") => {
  if (!value) return "";
  const diffDays = Math.floor((Date.now() - new Date(value).getTime()) / 86400000);
  return formatDaysAgo(diffDays, language);
};

const normalizeCellValue = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
};

// Derive "different" purely from the values actually rendered, so the
// amber highlight can never disagree with what's shown on screen -
// regardless of what the backend's isDifferent flag says.
const computeIsDifferent = (values = []) => {
  const normalized = values.map((value) => normalizeCellValue(value));
  return new Set(normalized).size > 1;
};

/* ----------------------------- Vehicle card ----------------------------- */

const CompareVehicleCard = ({ currency, vehicle, onRemove }) => {
  const { language, st } = useLanguage();

  return (
  <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#e6ebf3] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:rounded-2xl">
    <div
      className="relative aspect-[4/3] w-full shrink-0 bg-slate-100 bg-cover bg-center sm:aspect-[1.5]"
      style={{
        backgroundImage: vehicle.image
          ? `url("${vehicle.image}")`
          : "linear-gradient(135deg,#dbeafe,#e2e8f0)",
      }}
    >
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />

      <button
        type="button"
        onClick={() => onRemove(vehicle.id)}
        className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-sm ring-1 ring-slate-200/80 hover:bg-red-50 hover:text-red-500 sm:left-3 sm:top-3 sm:h-8 sm:w-8"
        aria-label={`Remove ${vehicle.title}`}
      >
        <X size={12} className="sm:hidden" />
        <X size={14} className="hidden sm:block" />
      </button>

      <SaveVehicleButton
        listingId={vehicle.id}
        initialSaved={vehicle.isSaved}
        label={st("Save")}
        savedLabel={st("Saved")}
        className="absolute right-2 top-2 hidden h-8 items-center gap-1 rounded-full bg-slate-950/80 px-3 text-[11px] font-black text-white hover:bg-slate-900 sm:right-3 sm:top-3 sm:inline-flex"
      />

      {vehicle.views ? (
        <span className="absolute bottom-2 right-2 hidden items-center gap-1 rounded-full bg-slate-950/55 px-2 py-1 text-[11px] font-semibold text-white sm:right-3 sm:inline-flex">
          <Eye size={13} />
          {vehicle.views}
        </span>
      ) : null}

      {/* mobile carousel-style indicator, matches reference even for a single image */}
      <span className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 sm:hidden">
        <span className="h-1.5 w-1.5 rounded-full bg-white" />
      </span>
    </div>

    <div className="flex flex-1 flex-col p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-black leading-none text-[#202124] sm:text-2xl">
          {formatServicePrice(vehicle.price, {
            language,
            currency,
            listingType: vehicle.listingType,
            rentalPrices: vehicle.rentalPrices,
            emptyFallback: "-",
          })}
        </p>
        <p className="mt-0.5 hidden shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#a0a2a7] sm:flex">
          <Clock size={12} />
          {getRelativeDate(vehicle.publishedAt, language)}
        </p>
      </div>

      <Link
        href={listingHref(vehicle.canonicalPath || buildListingPath(vehicle) || `/listing/${vehicle.id}`, language)}
        className="mt-2 block text-sm font-black leading-5 text-[#2454ef] hover:text-blue-700 sm:text-base sm:leading-5"
      >
        <LocalizedText>{vehicle.title}</LocalizedText>
      </Link>

      <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:flex">
        {Object.values(vehicle.quickSpecs || {})
          .filter(Boolean)
          .slice(0, 4)
          .map((item) => (
            <span
              key={item}
              className="rounded-full bg-[#f5f5f6] px-2 py-1 text-[11px] font-semibold text-[#9fa1a5]"
            >
              {st(item)}
            </span>
          ))}
      </div>

      <p className="mt-2.5 hidden truncate text-xs font-semibold text-[#9fa1a5] sm:block">
        {vehicle.location || "-"}
      </p>

      <p className="mt-1.5 hidden items-center gap-1.5 text-xs font-bold text-[#202124] sm:flex">
        {vehicle.seller?.name || vehicle.dealer || st("Seller")}
        {vehicle.seller?.isVerified ? (
          <BadgeCheck size={14} className="text-emerald-500" />
        ) : null}
      </p>

      <Link
        href={listingHref(vehicle.canonicalPath || buildListingPath(vehicle) || `/listing/${vehicle.id}`, language)}
        className="mt-3 flex h-9 items-center justify-center rounded-lg bg-[#2454ef] text-xs font-black text-white transition hover:bg-blue-700 sm:mt-4 sm:h-11 sm:rounded-xl sm:text-sm sm:mt-auto"
      >
        {st("View Details")}
      </Link>
    </div>
  </article>
  );
};

const AddVehicleCard = ({ href }) => {
  const { st } = useLanguage();

  return (
  <Link
    href={href}
    className="group flex h-full min-h-[230px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 text-slate-400 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-500 sm:min-h-[220px] sm:gap-3 sm:rounded-2xl">
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 transition group-hover:text-blue-500 sm:h-11 sm:w-11">
      <Plus size={16} className="sm:hidden" />
      <Plus size={20} className="hidden sm:block" />
    </span>
    <span className="text-xs font-black sm:text-sm">{st("Add Vehicle")}</span>
  </Link>
  );
};

const SelectedComparePlaceholderCard = ({ item }) => (
  <article className="flex min-h-[150px] flex-col overflow-hidden rounded-xl border border-[#e6ebf3] bg-white shadow-sm sm:min-h-[220px] sm:rounded-2xl">
    <div
      className="aspect-[4/3] w-full bg-slate-100 bg-cover bg-center sm:aspect-[1.5]"
      style={{
        backgroundImage: item.image
          ? `url("${item.image}")`
          : "linear-gradient(135deg,#dbeafe,#e2e8f0)",
      }}
    />
    <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-4">
      <p className="line-clamp-2 text-xs font-black leading-4 text-[#2454ef] sm:text-base sm:leading-5">
        <LocalizedText>{item.title}</LocalizedText>
      </p>
      <span className="mt-3 inline-flex w-fit rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-black text-blue-600"><LocalizedText>{"1/3 added"}</LocalizedText></span>
    </div>
  </article>
);

const ClearComparisonModal = ({ isOpen, onCancel, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 px-4 py-4">
      <button
        type="button"
        aria-label="Cancel clear comparison"
        onClick={onCancel}
        className="absolute inset-0 cursor-default"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-comparison-title"
        className="relative w-full max-w-[384px] rounded-2xl bg-white px-6 py-6 shadow-[0_24px_70px_rgba(15,23,42,0.24)]"
      >
        <h2
          id="clear-comparison-title"
          className="text-[20px] font-black leading-6 text-[#101828]"
        ><LocalizedText>{"Clear comparison?"}</LocalizedText></h2>
        <p className="mt-3 text-[14px] font-medium leading-6 text-[#667797]"><LocalizedText>{"This will remove all vehicles from your current comparison. This action cannot be undone."}</LocalizedText></p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#dfe6f1] bg-white text-[13px] font-black text-[#344054] transition hover:bg-slate-50"
          ><LocalizedText>{"Cancel"}</LocalizedText></button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex h-11 flex-1 items-center justify-center rounded-xl bg-red-500 text-[13px] font-black text-white transition hover:bg-red-600"
          ><LocalizedText>{"Clear All"}</LocalizedText></button>
        </div>
      </section>
    </div>
  );
};

/* ------------------------- Mobile sticky summary ------------------------- */
// Compact "vs" bar that sticks to the top of the viewport on mobile while
// scrolling through the spec table below, so the vehicles being compared
// stay visible (matches the reference mobile design).

const MobileStickyVehicleBar = ({ currency, vehicles, onRemove }) => {
  const { language } = useLanguage();
  if (!vehicles.length) return null;

  return (
    <div
      className="scrollbar-none sticky top-0 z-30 flex snap-x snap-mandatory gap-2 overflow-x-auto border-b border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur sm:hidden"
    >
      {vehicles.map((vehicle) => (
        <div
          key={vehicle.id}
          className="relative flex w-[72vw] min-w-[220px] max-w-[280px] shrink-0 snap-start items-center gap-2 rounded-lg bg-slate-50 p-1.5 ring-1 ring-slate-100"
        >
          <button
            type="button"
            onClick={() => onRemove(vehicle.id)}
            className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-red-500"
            aria-label={`Remove ${vehicle.title}`}
          >
            <X size={10} />
          </button>
          <div
            className="h-9 w-9 shrink-0 rounded-md bg-slate-200 bg-cover bg-center"
            style={{
              backgroundImage: vehicle.image
                ? `url("${vehicle.image}")`
                : "linear-gradient(135deg,#dbeafe,#e2e8f0)",
            }}
          />
          <div className="min-w-0 pr-3">
            <p className="truncate text-[10px] font-black leading-tight text-[#202124]">
              <LocalizedText>{vehicle.title}</LocalizedText>
            </p>
            <p className="truncate text-[10px] font-black text-[#2454ef]">
              {formatServicePrice(vehicle.price, {
                language,
                currency,
                listingType: vehicle.listingType,
                rentalPrices: vehicle.rentalPrices,
                emptyFallback: "-",
              })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

/* ------------------------------ Spec table ------------------------------ */

const LABEL_COL = 120; // px
const VALUE_COL = 140; // px (minimum)

const CompareTable = ({ sections, vehicles, showDifferencesOnly }) => {
  const [collapsedKeys, setCollapsedKeys] = useState(() => new Set());
  const scrollRef = useRef(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  // scroll container की visible width नापते हैं, ताकि section header
  // sticky रहे और scroll के साथ बाहर न जाए
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setViewportWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visibleSections = sections
    .map((section) => ({
      ...section,
      rows: (section.rows || [])
        .map((row) => ({ ...row, isDifferent: computeIsDifferent(row.values) }))
        .filter((row) => {
          const hasAnyValue = (row.values || []).some(
            (v) => v !== null && v !== undefined && v !== "",
          );
          return hasAnyValue && (!showDifferencesOnly || row.isDifferent);
        }),
    }))
    .filter((section) => section.rows.length);

  const toggleSection = (key) => {
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!visibleSections.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
        <LocalizedText>{"No comparable differences found for the selected vehicles."}</LocalizedText>
      </div>
    );
  }

  const gridTemplate = `${LABEL_COL}px repeat(${vehicles.length}, minmax(${VALUE_COL}px, 1fr))`;
  const minTableWidth = LABEL_COL + VALUE_COL * vehicles.length;

  const renderCellContent = (cellValue) => {
    if (cellValue === "Yes") {
      return (
        <span className="inline-flex items-center gap-1.5 text-emerald-600">
          <Check size={13} />
          <LocalizedText>{"Yes"}</LocalizedText>
        </span>
      );
    }
    if (cellValue === "No") {
      return (
        <span className="text-slate-400">
          <LocalizedText>{"No"}</LocalizedText>
        </span>
      );
    }
    return cellValue;
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e6ebf3] bg-white">
      {/* ✅ पूरी table के लिए सिर्फ़ यही एक horizontal scroll container */}
      <div ref={scrollRef} className="scrollbar-none overflow-x-auto">
        <div style={{ minWidth: minTableWidth }}>
          {/* Vehicle header row: columns के साथ ही scroll होगी */}
          <div
            className="grid border-b border-slate-100 bg-white"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="sticky start-0 z-[2] bg-white" />
            {vehicles.map((vehicle) => (
              <div key={vehicle.id} className="flex items-center gap-2 px-2 py-2">
                <div
                  className="h-9 w-9 shrink-0 rounded-md bg-slate-200 bg-cover bg-center"
                  style={{
                    backgroundImage: vehicle.image
                      ? `url("${vehicle.image}")`
                      : "linear-gradient(135deg,#dbeafe,#e2e8f0)",
                  }}
                />
                <p className="line-clamp-2 text-[11px] font-black leading-tight text-[#202124]">
                  <LocalizedText>{vehicle.title}</LocalizedText>
                </p>
              </div>
            ))}
          </div>

          {visibleSections.map((section) => {
            const isCollapsed = collapsedKeys.has(section.key);

            return (
              <section key={section.key} className="border-b border-slate-100 last:border-b-0">
                {/* Header sticky है, scroll के साथ हिलेगा नहीं */}
                <div className="bg-[#f8fafc]">
                  <button
                    type="button"
                    onClick={() => toggleSection(section.key)}
                    style={{ width: viewportWidth || "100%" }}
                    className="sticky start-0 flex items-center justify-between gap-3 px-4 py-3.5 text-start sm:px-5 sm:py-4"
                  >
                    <h2 className="text-sm font-black text-[#202124] sm:text-base">
                      <LocalizedText>{section.title}</LocalizedText>
                    </h2>
                    <ChevronRight
                      size={16}
                      className={`shrink-0 text-slate-400 transition-transform ${
                        isCollapsed ? "rotate-90" : "-rotate-90"
                      }`}
                    />
                  </button>
                </div>

                {!isCollapsed ? (
                  <div className="divide-y divide-slate-50">
                    {section.rows.map((row) => (
                      <div
                        key={`${section.key}-${row.key}`}
                        className="grid min-h-12 text-xs sm:text-sm"
                        style={{ gridTemplateColumns: gridTemplate }}
                      >
                        <div className="sticky start-0 z-[1] flex items-center gap-1.5 bg-white px-3 py-3 font-bold text-slate-500 sm:px-4">
                          <LocalizedText>{row.label}</LocalizedText>
                          {row.isDifferent ? (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          ) : null}
                        </div>

                        {vehicles.map((vehicle, index) => {
                          const cellValue = normalizeCellValue(row.values?.[index]);
                          return (
                            <div
                              key={`${row.key}-${vehicle.id}`}
                              className={`flex items-center px-3 py-3 font-bold text-slate-700 sm:px-4 ${
                                row.isDifferent ? "bg-amber-50/60" : "bg-white"
                              }`}
                            >
                              {renderCellContent(cellValue)}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------- Page ---------------------------------- */

const CompareContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedCountry } = useLocation();
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const [ids, setIds] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [storedCompareItems, setStoredCompareItems] = useState([]);

  const queryIds = searchParams.get("ids") || "";

  useEffect(() => {
    void Promise.resolve().then(() => {
      const idsFromUrl = parseIds(queryIds);
      const storageItems = getCompareItems();
      const nextIds = idsFromUrl.length ? idsFromUrl : storageItems.map((item) => item.id);
      setStoredCompareItems(storageItems);
      setIds(nextIds);
    });
  }, [queryIds]);

  useEffect(() => {
    let isActive = true;

    const loadComparison = async () => {
      setCompareData(null);
      setError("");

      if (ids.length < 2) {
        setIsLoading(false);
        return;
      }

      if (ids.length > 3) {
        setIsLoading(false);
        setError("You can compare maximum 3 vehicles at a time.");
        return;
      }

      try {
        setIsLoading(true);
        const data = await comparePublicListingsApi(ids);
        if (!isActive) return;

        setCompareData(data);
        saveCompareItems(
          data.vehicles.map((vehicle) => ({
            id: vehicle.id,
            categoryId: data.category.id,
            categoryName: data.category.name,
            vehicleFormType: data.category.vehicleFormType,
            title: vehicle.title,
            image: vehicle.image,
          })),
        );
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError.response?.data?.message ||
              loadError.message ||
              "Unable to compare selected vehicles.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadComparison();

    return () => {
      isActive = false;
    };
  }, [ids]);

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const selectedIds = compareData?.vehicles?.map((vehicle) => vehicle.id) || ids;
    const url = new URL("/compare", window.location.origin);
    if (selectedIds.length) {
      url.searchParams.set("ids", selectedIds.join(","));
    }
    return url.toString();
  }, [compareData, ids]);

  const handleShare = () => setIsShareOpen(true);

  const handleRemove = (vehicleId) => {
    removeCompareItem(vehicleId);
    const nextIds = ids.filter((id) => id !== vehicleId);
    setStoredCompareItems((current) => current.filter((item) => item.id !== vehicleId));
    setIds(nextIds);
    router.replace(nextIds.length ? `/compare?ids=${nextIds.join(",")}` : "/compare");
  };

  const handleClear = () => {
    setIsClearConfirmOpen(false);
    clearCompareItems();
    setStoredCompareItems([]);
    setIds([]);
    setCompareData(null);
    router.replace("/compare");
  };

  const addVehicleHref = compareData?.category?.id
    ? buildCategorySearchHref(getCompareSearchCategoryKey(compareData.category), {
        categoryId: compareData.category.id,
      })
    : storedCompareItems[0]?.categoryId
      ? buildCategorySearchHref(
          getCompareSearchCategoryKey({
            name: storedCompareItems[0].categoryName,
            vehicleFormType: storedCompareItems[0].vehicleFormType,
          }),
          { categoryId: storedCompareItems[0].categoryId },
        )
    : "/search";

  const pendingCompareItems = storedCompareItems.filter((item) => ids.includes(item.id));

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <section className="site-container py-5 sm:py-7">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400 sm:text-sm">
          <Link href="/"><LocalizedText>{"Home"}</LocalizedText></Link>
          <ChevronRight size={14} />
          <span className="text-slate-800"><LocalizedText>{"Compare Vehicles"}</LocalizedText></span>
          {ids.length ? (
            <>
              <ChevronRight size={14} />
              <span>{ids.length}<LocalizedText>{" vehicles"}</LocalizedText></span>
            </>
          ) : null}
        </nav>

        <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#202124] sm:text-3xl"><LocalizedText>{"Compare Vehicles"}</LocalizedText></h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 sm:text-sm">
              <LocalizedText>{ids.length >= 2
                ? `Comparing ${Math.min(ids.length, 3)} vehicles side-by-side`
                : "Add at least 2 vehicles from the same category"}</LocalizedText>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              disabled={!ids.length}
              className="hidden h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-black text-slate-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
            >
              <Share2 size={14} /><LocalizedText>{"Share"}</LocalizedText></button>
            <button
              type="button"
              onClick={() => setIsClearConfirmOpen(true)}
              disabled={!ids.length}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-black text-slate-600 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 size={14} /><LocalizedText>{"Clear All"}</LocalizedText></button>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-[#e6ebf3] bg-white shadow-sm sm:mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
            {/* Desktop/tablet controls */}
            <div className="hidden flex-wrap items-center gap-2 sm:flex sm:gap-3">
              <span className="text-sm font-black text-[#202124]"><LocalizedText>{"Comparing"}</LocalizedText></span>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-600">
                {Math.min(ids.length, 3)}/3
              </span>
              <button
                type="button"
                onClick={() => setShowDifferencesOnly((value) => !value)}
                className={`rounded-full border px-3 py-1 text-xs font-black ${
                  showDifferencesOnly
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              ><LocalizedText>{"Show Differences Only"}</LocalizedText></button>
            </div>

            {/* Mobile controls: Share + "Show Only Differences" checkbox,
                matching the reference mobile layout. */}
            <div className="flex w-full items-center justify-between gap-3 sm:hidden">
              <button
                type="button"
                onClick={handleShare}
                disabled={!ids.length}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Share2 size={14} /><LocalizedText>{"Share"}</LocalizedText></button>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={showDifferencesOnly}
                  onChange={() => setShowDifferencesOnly((value) => !value)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                /><LocalizedText>{"Show Only Differences"}</LocalizedText></label>
            </div>

            {error ? (
              <button
                type="button"
                onClick={() => router.refresh()}
                className="inline-flex items-center gap-2 text-xs font-black text-blue-600"
              >
                <RotateCcw size={14} /><LocalizedText>{"Retry"}</LocalizedText></button>
            ) : null}
          </div>

          {isLoading ? (
            <div className="flex min-h-72 items-center justify-center">
              <Loader2 size={28} className="animate-spin text-blue-600" />
            </div>
          ) : error ? (
            <div className="m-4 rounded-2xl border border-red-100 bg-red-50 p-6 text-center sm:p-8">
              <p className="text-sm font-bold text-red-600">{error}</p>
              <Link
                href="/search"
                className="mt-4 inline-flex h-10 items-center rounded-full bg-blue-600 px-5 text-sm font-black text-white"
              ><LocalizedText>{"Browse Same Category Vehicles"}</LocalizedText></Link>
            </div>
          ) : ids.length < 2 ? (
            <div className="m-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center sm:p-6">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <BarChart3 size={26} />
              </div>
              <h2 className="mt-4 text-lg font-black text-slate-950 sm:text-xl"><LocalizedText>{"Select 2 or 3 vehicles to compare"}</LocalizedText></h2>
              <p className="mx-auto mt-2 max-w-md text-sm font-medium leading-6 text-slate-500"><LocalizedText>{"Open a vehicle detail page and use Compare. All selected vehicles must be from the same category."}</LocalizedText></p>
              <div className="mx-auto mt-5 grid max-w-2xl gap-3 text-start sm:grid-cols-2">
                {pendingCompareItems[0] ? (
                  <SelectedComparePlaceholderCard item={pendingCompareItems[0]} />
                ) : null}
                <AddVehicleCard href={addVehicleHref} />
              </div>
            </div>
          ) : compareData ? (
            <div className="mt-4 border-t border-slate-100 bg-slate-50/60 p-3 sm:p-4">
              <div
                className={`scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:grid sm:snap-none sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-3 ${
                  compareData.vehicles.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
              {compareData.vehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="w-[78vw] min-w-[260px] max-w-[310px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none sm:shrink"
                >
                  <CompareVehicleCard
                    currency={selectedCurrency}
                    vehicle={vehicle}
                    onRemove={handleRemove}
                  />
                </div>
              ))}
              {compareData.vehicles.length < 3 ? (
                <div className="w-[78vw] min-w-[260px] max-w-[310px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none sm:shrink">
                  <AddVehicleCard href={addVehicleHref} />
                </div>
              ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {compareData ? (
          <div className="mt-5 pb-6">
            <CompareTable
              sections={compareData.sections || []}
              vehicles={compareData.vehicles || []}
              showDifferencesOnly={showDifferencesOnly}
            />
          </div>
        ) : null}
      </section>
      <ShareModal
        description="Share this comparison with another buyer, seller, or teammate."
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title="Compare vehicles on GulfInCart"
        url={shareUrl}
      />
      <ClearComparisonModal
        isOpen={isClearConfirmOpen}
        onCancel={() => setIsClearConfirmOpen(false)}
        onConfirm={handleClear}
      />
    </div>
  );
};

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f7fb]" />}>
      <CompareContent />
    </Suspense>
  );
}
