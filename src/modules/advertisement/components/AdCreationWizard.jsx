"use client";

/* eslint-disable @next/next/no-img-element */

import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Image as ImageIcon,
  Megaphone,
  MessageCircle,
  Monitor,
  Phone,
  Shield,
  Smartphone,
  Tablet,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  createAdvertisementApi,
  getAdvertisementPromotionsApi,
  getAdvertisementSubscriptionsApi,
  renewAdvertisementApi,
  saveAdvertisementDraftApi,
  submitAdvertisementDraftApi,
} from "@/modules/advertisement/api/advertisementApi";
import {
  getPendingPaymentRedirect,
  redirectToPaymentUrl,
} from "@/modules/payment/paymentPopup";
import { getMyWalletApi } from "@/modules/wallet/api/walletApi";
import CountryCodeSelect from "@/components/common/CountryCodeSelect";
import { getDealerProfileMasterOptionsApi } from "@/modules/catalog/api/catalogApi";
import { getUiAssetUrl } from "@/utils/uiAssets";

const steps = ["Package", "Creative", "Settings", "Review", "Payment", "Done"];

const normalizeWizardStep = (step) => {
  const numericStep = Number(step || 1);

  if (numericStep <= 3) return numericStep;
  if (numericStep === 4) return 4;
  if (numericStep === 5) return 4;
  if (numericStep === 6) return 6;
  return 6;
};

const fallbackBusinessCategoryOptions = [
  { code: "CAR_DEALERS_SHOWROOMS", label: "Car Dealers / Showrooms" },
  { code: "MOTORCYCLE_DEALERS", label: "Motorcycle Dealers" },
  { code: "COMMERCIAL_VEHICLE_DEALERS", label: "Commercial Vehicle Dealers" },
  { code: "HEAVY_EQUIPMENT_DEALERS", label: "Heavy Equipment Dealers" },
  { code: "BUGGY_ATV_DEALERS", label: "Buggy / ATV Dealers" },
  { code: "CARAVAN_MOTORHOME_DEALERS", label: "Caravan / Motorhome Dealers" },
  { code: "VEHICLE_RENTAL_COMPANIES", label: "Vehicle Rental Companies" },
  {
    code: "HEAVY_EQUIPMENT_RENTAL_COMPANIES",
    label: "Heavy Equipment Rental Companies",
  },
  { code: "SPARE_PARTS_ACCESSORIES", label: "Spare Parts & Accessories" },
  { code: "TYRE_SHOPS", label: "Tyre Shops" },
  { code: "BATTERY_SHOPS", label: "Battery Shops" },
  { code: "GARAGES_AUTO_REPAIR", label: "Garages / Auto Repair" },
  { code: "VEHICLE_SERVICE_CENTRES", label: "Vehicle Service Centres" },
  { code: "CAR_WASH_DETAILING", label: "Car Wash & Detailing" },
  {
    code: "CAR_CARE_POLISHING_CERAMIC",
    label: "Car Care / Polishing / Ceramic Coating",
  },
  { code: "AUTO_ELECTRICAL_SERVICES", label: "Auto Electrical Services" },
  { code: "VEHICLE_AC_SERVICES", label: "Vehicle AC Services" },
  { code: "VEHICLE_INSURANCE", label: "Vehicle Insurance" },
  { code: "VEHICLE_FINANCE_AUTO_LOANS", label: "Vehicle Finance / Auto Loans" },
  { code: "TOWING_ROADSIDE_ASSISTANCE", label: "Towing & Roadside Assistance" },
  {
    code: "VEHICLE_RECOVERY_TRANSPORT",
    label: "Vehicle Recovery / Transport Services",
  },
  {
    code: "CAR_MODIFICATION_ACCESSORIES",
    label: "Car Modification & Accessories",
  },
  { code: "OTHER_AUTOMOTIVE_BUSINESS", label: "Other Automotive Business" },
];

const gccCountries = [
  { name: "Bahrain", iso2: "BH" },
  { name: "Saudi Arabia", iso2: "SA" },
  { name: "United Arab Emirates", iso2: "AE" },
  { name: "Qatar", iso2: "QA" },
  { name: "Kuwait", iso2: "KW" },
  { name: "Oman", iso2: "OM" },
];

const countryDialCodes = {
  AE: "+971",
  BH: "+973",
  KW: "+965",
  OM: "+968",
  QA: "+974",
  SA: "+966",
};

const mobileNationalMaxLengths = {
  AE: 9,
  BH: 8,
  KW: 8,
  OM: 8,
  QA: 8,
  SA: 9,
};

const getCallingCode = (countryIso) => countryDialCodes[countryIso] || "+973";

const getMobileMaxLength = (countryIso) =>
  mobileNationalMaxLengths[countryIso] || 15;

const normalizePhoneInput = (phone, countryIso) =>
  String(phone || "")
    .replace(/\D/g, "")
    .slice(0, getMobileMaxLength(countryIso));

const getLocalPhoneDigits = (value, countryIso) => {
  const dialDigits = getCallingCode(countryIso).replace(/\D/g, "");
  const digits = String(value || "").replace(/\D/g, "");
  const localDigits = digits.startsWith(dialDigits)
    ? digits.slice(dialDigits.length)
    : digits;

  return normalizePhoneInput(localDigits, countryIso);
};

const buildPhoneContact = (countryIso, phone) =>
  `${getCallingCode(countryIso)} ${normalizePhoneInput(phone, countryIso)}`.trim();

const validateCountryPhone = (value, countryIso, label) => {
  const localDigits = getLocalPhoneDigits(value, countryIso);
  const expectedLength = getMobileMaxLength(countryIso);

  if (!localDigits) return `${label} is required`;
  if (localDigits.length !== expectedLength) {
    return `${label} must be ${expectedLength} digits for ${getCallingCode(countryIso)}`;
  }

  return "";
};

const placements = [
  {
    category: "HOME_PAGE_BANNER",
    title: "Home Page Banner",
    label: "Highest Visibility",
    labelClass: "bg-blue-50 text-blue-600",
    description:
      "Prime visibility in the main banner area of the GulfInCart homepage. Seen by every visitor the moment they land on the site.",
    dimensions: "1440 x 300 px",
    deviceDimensions: {
      desktop: { width: 1440, height: 300 },
      tablet: { width: 1024, height: 213 },
      mobile: { width: 816, height: 300 },
    },
    preview: "homepage",
    previewImageUrl:
      getUiAssetUrl("ui/ads-form/homepage-banner-preview.webp"),
  },
  {
    category: "LISTING_BANNER",
    title: "Listing Page Banner",
    label: "High Intent",
    labelClass: "bg-emerald-50 text-emerald-600",
    description:
      "Displayed inside active vehicle listing pages. Reaches buyers who are already browsing and ready to purchase.",
    dimensions: "1440 x 250 px",
    deviceDimensions: {
      desktop: { width: 1440, height: 250 },
      tablet: { width: 1024, height: 180 },
      mobile: { width: 408, height: 130 },
    },
    preview: "listing",
    previewImageUrl:
      getUiAssetUrl("ui/ads-form/listingpage-banner-preview.webp"),
  },
  {
    category: "SMALL_ADVERTISEMENT_SPACE",
    title: "Small Ad Space",
    label: "Cost Effective",
    labelClass: "bg-orange-50 text-orange-600",
    description:
      "Sidebar and inline card slots across the platform. Ideal for sustained brand presence at an accessible price point.",
    dimensions: "300 x 425 px",
    deviceDimensions: {
      desktop: { width: 300, height: 425 },
      tablet: { width: 240, height: 340 },
      mobile: { width: 160, height: 227 },
    },
    preview: "small",
    previewImageUrl:
      getUiAssetUrl("ui/ads-form/small-ad-space-preview.webp"),
  },
];

const emptyCreative = {
  desktop: null,
  tablet: null,
  mobile: null,
};

const formatCurrency = (value, decimals = 3, currency = "BHD") => {
  if (value === null || value === undefined) return "Coming Soon";
  return `${currency} ${(Number(value) || 0).toFixed(decimals)}`;
};

const getTierPrice = (pricingTiers = [], days) => {
  const tier = pricingTiers.find(
    (item) => Number(item.durationDays) === Number(days),
  );

  return tier ? Number(tier.price) : 0;
};

const hasConfiguredPrice = (value) =>
  value !== null &&
  value !== undefined &&
  !(typeof value === "string" && value.trim() === "") &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0;

const hasConfiguredTierPrice = (pricingTiers = [], days) => {
  const tier = pricingTiers.find(
    (item) => Number(item.durationDays) === Number(days),
  );

  return Boolean(tier) && hasConfiguredPrice(tier.price);
};

const getMostPopularDuration = (pricingTiers = []) =>
  pricingTiers.find((item) => item.isMostPopular)?.durationDays || 30;

const getBundlePrice = (bundle) => Number(bundle?.bundlePrice || 0);

const hasConfiguredBundlePrice = (bundle) =>
  Boolean(bundle) && hasConfiguredPrice(bundle.bundlePrice);

const isLaunchOfferActiveForDuration = (launchOffer, durationDays) => {
  if (!launchOffer?.enabled) return false;
  if (Number(launchOffer.triggerDurationDays || 30) !== Number(durationDays))
    return false;

  const now = Date.now();
  if (launchOffer.validFrom && new Date(launchOffer.validFrom).getTime() > now)
    return false;
  if (
    launchOffer.validUntil &&
    new Date(launchOffer.validUntil).getTime() < now
  )
    return false;

  return Number(launchOffer.freeAdditionalDays || 0) > 0;
};

const getLaunchOfferName = (launchOffer) =>
  String(launchOffer?.title || "Launch Offer").trim() || "Launch Offer";

const deviceLabels = {
  desktop: "Desktop",
  tablet: "Tablet",
  mobile: "Mobile",
};

const durationOptions = [7, 15, 30, 60, 90];

const getDeviceDimensions = (placement, device) =>
  placement?.deviceDimensions?.[device] ||
  placement?.deviceDimensions?.desktop ||
  null;

const getDeviceDimensionLabel = (placement, device) => {
  const dimensions = getDeviceDimensions(placement, device);

  if (!dimensions) {
    return placement?.dimensions || "-";
  }

  return `${dimensions.width} x ${dimensions.height} px`;
};

const getAspectRatioStyle = (dimensions) =>
  dimensions?.width && dimensions?.height
    ? { aspectRatio: `${dimensions.width} / ${dimensions.height}` }
    : undefined;

const getAspectRatioStyleFromLabel = (label) => {
  const [, width, height] =
    String(label || "").match(/(\d+)\s*x\s*(\d+)/i) || [];

  return width && height ? { aspectRatio: `${width} / ${height}` } : undefined;
};

const getTaxMeta = (subscription) => {
  const taxName = subscription?.taxName || "VAT";
  const percentage = subscription?.vatEnabled
    ? Number(subscription.vatPercentage || 0)
    : 0;

  return {
    taxName,
    percentage,
    label: subscription?.vatEnabled ? `${taxName} (${percentage}%)` : taxName,
  };
};

const objectUrlCache = new WeakMap();

const getObjectUrl = (file) => {
  if (!file) {
    return "";
  }

  if (file.url) {
    return file.url;
  }

  if (!objectUrlCache.has(file)) {
    objectUrlCache.set(file, URL.createObjectURL(file));
  }

  return objectUrlCache.get(file);
};

const WizardProgress = ({ currentStep }) => (
  <div className="border-b border-slate-100 px-3 py-2 lg:px-5">
    <div
      className="grid items-start gap-1.5"
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isCompleted = stepNumber < currentStep;
        const isActive = stepNumber === currentStep;

        return (
          <div key={step} className="relative flex flex-col items-center">
            {index > 0 ? (
              <span
                className={`absolute end-1/2 top-3 h-0.5 w-full ${
                  isCompleted || isActive ? "bg-emerald-500" : "bg-slate-200"
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                isCompleted
                  ? "bg-emerald-500 text-white"
                  : isActive
                    ? "bg-blue-600 text-white"
                    : "bg-slate-200 text-slate-400"
              }`}
            >
              {isCompleted ? <Check size={14} /> : stepNumber}
            </span>
            <span
              className={`mt-1 hidden text-[10px] font-semibold sm:block ${
                isCompleted
                  ? "text-emerald-500"
                  : isActive
                    ? "text-blue-600"
                    : "text-slate-400"
              }`}
            >
              {step}
            </span>
          </div>
        );
      })}
    </div>
  </div>
);

const PlacementSketch = ({ imageUrl, title }) => (
  <div className="overflow-hidden rounded-xl bg-slate-50 p-2">
    <div className="h-[180px] overflow-hidden rounded-lg bg-white ring-1 ring-slate-100">
      <img
        src={imageUrl}
        alt={`${title} preview`}
        className="h-full w-full object-cover"
      />
    </div>
  </div>
);

const UploadBox = ({ dimensions, file, label, onChange }) => {
  const previewUrl = getObjectUrl(file);
  const dimensionLabel = dimensions || "-";

  return (
    <label className="flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-center hover:border-blue-300 hover:bg-blue-50/40">
      {previewUrl ? (
        <span
          className="mb-3 flex w-full max-w-[220px] items-center justify-center overflow-hidden rounded-xl bg-white p-1 ring-1 ring-slate-200"
          style={getAspectRatioStyleFromLabel(dimensionLabel)}
        >
          <img
            src={previewUrl}
            alt={`${label} preview`}
            className="h-full w-full object-contain"
          />
        </span>
      ) : (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
          <ImageIcon size={21} />
        </span>
      )}
      <span className="text-sm font-bold text-slate-950">
        Drag & drop your {label} here
      </span>
      <span className="mt-1 text-xs font-medium text-slate-500">
        or click to browse files
      </span>
      <span className="mt-3 rounded-lg bg-slate-200 px-3 py-1 text-[11px] font-medium text-slate-500">
        JPG - PNG - WEBP - Max 5MB
      </span>
      <span className="mt-2 text-[11px] font-black uppercase tracking-wide text-blue-600">
        Required: {dimensionLabel}
      </span>
      <input
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => onChange(event.target.files?.[0] || null)}
      />
    </label>
  );
};

const BrowserChrome = ({ children, className = "" }) => (
  <div
    className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${className}`}
  >
    <div className="flex h-8 items-center gap-1.5 bg-slate-800 px-3">
      <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      <span className="ms-3 h-4 flex-1 rounded-md bg-slate-600" />
    </div>
    <div className="h-8 bg-slate-950 px-3 py-2 text-[10px] font-bold text-white">
      GulfInCart
    </div>
    {children}
  </div>
);

const ImageSlot = ({
  alt,
  children,
  className = "",
  dimensions,
  imageUrl,
  fit = "cover",
}) => (
  <div
    className={`relative overflow-hidden rounded-md border border-blue-500 bg-blue-50 ${className}`}
    style={getAspectRatioStyle(dimensions)}
  >
    {imageUrl ? (
      <img
        src={imageUrl}
        alt={alt}
        className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
      />
    ) : (
      <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-blue-500">
        Ad Preview
      </div>
    )}
    {children}
  </div>
);

const PreviewAdContactButtons = ({ details }) => {
  const hasCall = Boolean(details?.callPhone);
  const hasWhatsapp = Boolean(details?.whatsappPhone);

  if (!hasCall && !hasWhatsapp) return null;

  return (
    <div className="absolute bottom-2 end-2 z-10 flex max-w-[86%] flex-wrap justify-end gap-1.5">
      {hasCall ? (
        <span className="inline-flex items-center justify-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-black text-[#2454ef] shadow-sm ring-1 ring-[#dbe4f0]">
          <Phone size={11} />
          Call
        </span>
      ) : null}
      {hasWhatsapp ? (
        <span className="inline-flex items-center justify-center gap-1 rounded-full bg-[#18b56f] px-2.5 py-1.5 text-[10px] font-black text-white shadow-sm">
          <MessageCircle size={11} />
          WhatsApp
        </span>
      ) : null}
    </div>
  );
};

const createBundleSlots = (bundle, fallbackDetails = {}) => {
  const slots = [];

  (bundle?.items || []).forEach((item) => {
    const quantity = Math.max(1, Number(item.quantity || 1));

    for (let index = 1; index <= quantity; index += 1) {
      slots.push({
        slotIndex: slots.length + 1,
        category: item.category,
        categoryLabel: item.categoryLabel || "Advertisement",
        name: "",
    redirectTo: "",
        details: {
          businessName: fallbackDetails.businessName || "",
          businessCategoryCode: fallbackDetails.businessCategoryCode || "",
          countryIso: fallbackDetails.countryIso || "",
          callPhone: fallbackDetails.callPhone || "",
          whatsappPhone: fallbackDetails.whatsappPhone || "",
        },
        creatives: { desktop: null, tablet: null, mobile: null },
      });
    }
  });

  return slots;
};

const hasSlotCreative = (slot, device) => Boolean(slot.creatives?.[device]);

const getSlotMissingFields = (slot, countryIso) => {
  const missing = [];
  if (!slot.name?.trim()) missing.push("name");
  if (!slot.details?.businessName?.trim()) missing.push("business name");
  if (!slot.details?.businessCategoryCode) missing.push("business category");
  if (validateCountryPhone(slot.details?.callPhone, countryIso, "Call phone number")) {
    missing.push("call number");
  }
  if (validateCountryPhone(slot.details?.whatsappPhone, countryIso, "WhatsApp number")) {
    missing.push("WhatsApp number");
  }
  ["desktop", "tablet", "mobile"].forEach((device) => {
    if (!hasSlotCreative(slot, device)) missing.push(`${device} creative`);
  });
  return missing;
};

const ListingRows = () => (
  <div className="flex-1 space-y-2">
    {[0, 1, 2].map((item) => (
      <div
        key={item}
        className="flex h-10 gap-2 rounded-md border border-slate-200 bg-white p-1.5"
      >
        <span className="h-full w-12 rounded bg-slate-200" />
        <div className="flex-1 space-y-1.5 py-0.5">
          <span className="block h-2 rounded bg-slate-200" />
          <span className="block h-2 w-2/3 rounded bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);

const ListingStyleAdPreview = ({ contactDetails, dimensions, imageUrl, title }) => (
  <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <ImageSlot
      imageUrl={imageUrl}
      alt={`${title || "Advertisement"} listing preview`}
      className="w-full rounded-none border-0"
      dimensions={dimensions}
      fit="contain"
    >
      <PreviewAdContactButtons details={contactDetails} />
    </ImageSlot>
    <div className="space-y-2.5 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="block h-3 w-32 rounded bg-slate-200" />
          <span className="mt-2 block h-2.5 w-24 rounded bg-slate-100" />
        </div>
        <span className="h-7 w-16 shrink-0 rounded-full bg-blue-50" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <span className="h-8 rounded-lg bg-slate-100" />
        <span className="h-8 rounded-lg bg-slate-100" />
        <span className="h-8 rounded-lg bg-slate-100" />
      </div>
    </div>
  </div>
);

const PlacementCreativePreview = ({ contactDetails, device, file, placement }) => {
  const imageUrl = getObjectUrl(file);
  const previewType = placement?.preview || "homepage";
  const dimensions = getDeviceDimensions(placement, device);
  const deviceWidth =
    device === "desktop"
      ? "max-w-[760px]"
      : device === "tablet"
        ? "max-w-[520px]"
        : "max-w-[330px]";

  return (
    <div className="flex justify-center">
      <BrowserChrome className={`w-full ${deviceWidth}`}>
        <div className="bg-slate-50 p-3">
          {previewType === "homepage" ? (
            <>
              <ImageSlot
                imageUrl={imageUrl}
                alt={`${placement?.title || "Homepage"} advertisement`}
                className="w-full"
                dimensions={dimensions}
                fit="contain"
              >
                <PreviewAdContactButtons details={contactDetails} />
              </ImageSlot>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <span className="h-14 rounded-md bg-slate-200" />
                <span className="h-14 rounded-md bg-slate-200" />
                <span className="h-14 rounded-md bg-slate-200" />
              </div>
            </>
          ) : null}

          {previewType === "listing" ? (
            <>
              <h4 className="mb-2 text-xs font-black text-slate-900">
                Cars - 4,280 results
              </h4>
              <ImageSlot
                imageUrl={imageUrl}
                alt={`${placement?.title || "Listing"} advertisement`}
                className="mb-2 w-full"
                dimensions={dimensions}
                fit="contain"
              >
                <PreviewAdContactButtons details={contactDetails} />
              </ImageSlot>
              <ListingRows />
            </>
          ) : null}

          {previewType === "large" ? (
            <>
              <h4 className="mb-2 text-xs font-black text-slate-900">
                Cars - 4,280 results
              </h4>
              <div className="flex gap-2">
                <ImageSlot
                  imageUrl={imageUrl}
                  alt={`${placement?.title || "Large category"} advertisement`}
                  className="w-[112px] shrink-0"
                  dimensions={dimensions}
                  fit="contain"
                >
                  <PreviewAdContactButtons details={contactDetails} />
                </ImageSlot>
                <ListingRows />
              </div>
            </>
          ) : null}

          {previewType === "small" ? (
            <>
              <h4 className="mb-2 text-xs font-black text-slate-900">
                Vehicle Details
              </h4>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(220px,340px)]">
                <div className="space-y-2">
                  <span className="block aspect-[16/10] rounded-md bg-slate-200" />
                  <div className="grid grid-cols-2 gap-2">
                    <span className="block h-9 rounded-md bg-slate-200" />
                    <span className="block h-9 rounded-md bg-slate-200" />
                  </div>
                  <span className="block h-10 rounded-md bg-slate-100" />
                </div>
                <ListingStyleAdPreview
                  contactDetails={contactDetails}
                  dimensions={dimensions}
                  imageUrl={imageUrl}
                  title={placement?.title}
                />
              </div>
            </>
          ) : null}
        </div>
      </BrowserChrome>
    </div>
  );
};

const LockedCountryPhoneField = ({
  countryIso,
  disabled = false,
  error = "",
  onChange,
  value,
}) => {
  const effectiveCountryIso = countryIso || "BH";
  const localPhone = getLocalPhoneDigits(value, effectiveCountryIso);

  return (
    <div className="space-y-1.5">
      <div className="grid gap-2 min-[420px]:grid-cols-[175px_1fr]">
        <CountryCodeSelect
          countries={gccCountries}
          value={effectiveCountryIso}
          onChange={() => {}}
          getCallingCode={getCallingCode}
          disabled
          className={`h-10 rounded-xl border ${
            error ? "border-red-300" : "border-slate-200"
          }`}
          placement="top"
        />
        <input
          type="tel"
          dir="ltr"
          inputMode="numeric"
          value={localPhone}
          disabled={disabled}
          onChange={(event) =>
            onChange(buildPhoneContact(effectiveCountryIso, event.target.value))
          }
          maxLength={getMobileMaxLength(effectiveCountryIso)}
          placeholder="77677543"
          className={`h-10 rounded-xl border px-4 text-xs outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-slate-200 focus:ring-slate-100"
          }`}
        />
      </div>
      <p className={`text-xs font-medium ${error ? "text-red-600" : "text-slate-500"}`}>
        {error 
        // ||
        //   `Uses your account country code ${getCallingCode(effectiveCountryIso)}.`
          }
      </p>
    </div>
  );
};

const SummaryPanel = ({
  placement,
  durationDays,
  price,
  hasSelectedDuration,
  currency,
  taxMeta,
  packageType,
  selectedBundle,
  freeAdditionalDays,
}) => {
  const vat = Number(
    ((Number(price || 0) * taxMeta.percentage) / 100).toFixed(3),
  );
  const total = price + vat;
  const shouldHighlightTotal = hasSelectedDuration && price;
  const isBundle = packageType === "BUNDLE";

  return (
    <aside className="hidden max-h-full w-[280px] shrink-0 overflow-y-auto border-s border-slate-100 px-5 py-3 lg:block">
      <h3 className="text-sm font-bold text-slate-950">Order Summary</h3>
      <div className="mt-3 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">
            {isBundle ? "Bundle" : "Placement"}
          </span>
          <span className="text-end font-bold text-slate-950">
            {isBundle
              ? selectedBundle?.name || "Promotion Bundle"
              : placement?.title || "-"}
          </span>
        </div>
        {isBundle ? (
          <div className="space-y-0.5 rounded-lg bg-slate-50 p-2">
            {(selectedBundle?.items || []).map((item) => (
              <div
                key={item.category}
                className="flex justify-between gap-2 text-[11px]"
              >
                <span className="text-slate-500">{item.categoryLabel}</span>
                <span className="font-bold text-slate-700">
                  x{item.quantity}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Duration</span>
          <span className="font-bold text-slate-950">
            {hasSelectedDuration ? `${durationDays} Days` : "-"}
          </span>
        </div>
        {freeAdditionalDays > 0 ? (
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold text-emerald-700">
              Launch Offer – {freeAdditionalDays} Days Free
            </span>
          </div>
        ) : null}
        {isBundle ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-500">Original</span>
              <span className="font-bold text-slate-400 line-through">
                {formatCurrency(selectedBundle?.originalPrice, 3, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-emerald-600">Savings</span>
              <span className="font-bold text-emerald-700">
                {formatCurrency(selectedBundle?.savings, 3, currency)}
              </span>
            </div>
          </>
        ) : null}
        {hasSelectedDuration && price ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-500">Ad Fee</span>
              <span className="font-bold text-slate-950">
                {formatCurrency(price, 3, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">{taxMeta.label}</span>
              <span className="text-slate-400">
                {formatCurrency(vat, 3, currency)}
              </span>
            </div>
          </>
        ) : null}
      </div>
      <div
        className={`mt-3 flex items-center justify-between rounded-xl px-3 py-2.5 ${
          shouldHighlightTotal ? "bg-blue-50" : "bg-slate-50"
        }`}
      >
        <span
          className={`font-bold ${shouldHighlightTotal ? "text-blue-600" : "text-slate-400"}`}
        >
          Total
        </span>
        <span
          className={`text-lg font-black ${shouldHighlightTotal ? "text-blue-600" : "text-slate-400"}`}
        >
          {shouldHighlightTotal ? formatCurrency(total, 3, currency) : "-"}
        </span>
      </div>
      {/* {hasSelectedDuration && price ? (
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Estimated Reach
          </p>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">Daily impressions</span>
            <span className="font-bold text-slate-950">~9,800 / day</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">Avg. CTR</span>
            <span className="font-bold text-blue-600">3.6%</span>
          </div>
        </div>
      ) : null} */}
    </aside>
  );
};

function AdCreationWizard({
  draftAdvertisement = null,
  initialStep = null,
  onClose,
  renewalAdvertisement = null,
  user,
}) {
  const sourceAdvertisement = renewalAdvertisement || draftAdvertisement;
  const isRenewal = Boolean(renewalAdvertisement?._id);
  const isBundleSlot = Boolean(sourceAdvertisement?.bundleParentAdvertisement);
  const minimumStep = isBundleSlot ? 2 : 1;
  const [step, setStep] = useState(
    Math.max(
      minimumStep,
      Math.min(
        normalizeWizardStep(initialStep || sourceAdvertisement?.currentStep || minimumStep),
        steps.length,
      ),
    ),
  );
  const [subscriptions, setSubscriptions] = useState([]);
  const [promotionSettings, setPromotionSettings] = useState({
    bundles: [],
    launchOffer: null,
    promotionsAvailable: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [isWalletLoading, setIsWalletLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [pendingPaymentRedirect, setPendingPaymentRedirect] = useState(null);
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [draftId, setDraftId] = useState(isRenewal ? "" : draftAdvertisement?._id || "");
  const [businessCategoryOptions, setBusinessCategoryOptions] = useState(
    fallbackBusinessCategoryOptions,
  );
  const [bundleSlots, setBundleSlots] = useState([]);
  const [activeBundleSlotIndex, setActiveBundleSlotIndex] = useState(0);
  const [showBundleIncompletePrompt, setShowBundleIncompletePrompt] = useState(false);
  const [formData, setFormData] = useState({
    packageType:
      sourceAdvertisement?.packageType ||
      (sourceAdvertisement?.bundleCode ? "BUNDLE" : "INDIVIDUAL"),
    bundleCode: sourceAdvertisement?.bundleCode || "",
    category: sourceAdvertisement?.category || "",
    durationDays: sourceAdvertisement?.durationDays || 30,
    name: sourceAdvertisement?.name || "",
    redirectTo: sourceAdvertisement?.redirectTo || "",
    details: {
      businessName: sourceAdvertisement?.details?.businessName || "",
      businessCategoryCode:
        sourceAdvertisement?.details?.businessCategoryCode || "",
      countryIso:
        sourceAdvertisement?.details?.countryIso || user?.countryIso || "",
      callPhone:
        sourceAdvertisement?.details?.callPhone ||
        sourceAdvertisement?.details?.phones?.[0] ||
        "",
      whatsappPhone:
        sourceAdvertisement?.details?.whatsappPhone ||
        sourceAdvertisement?.details?.phones?.[1] ||
        "",
    },
    creatives: {
      desktop: sourceAdvertisement?.creatives?.desktop || null,
      tablet: sourceAdvertisement?.creatives?.tablet || null,
      mobile: sourceAdvertisement?.creatives?.mobile || null,
    },
  });

  useEffect(() => {
    let isMounted = true;

    const loadBusinessCategories = async () => {
      try {
        const options = await getDealerProfileMasterOptionsApi({
          key: "businessCategory",
          isActive: true,
        });

        if (!isMounted || !options?.length) return;

        setBusinessCategoryOptions(
          options.map((option) => ({
            code: option.value,
            label: option.label,
          })),
        );
      } catch {
        if (isMounted) {
          setBusinessCategoryOptions(fallbackBusinessCategoryOptions);
        }
      }
    };

    loadBusinessCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadPricing = async () => {
      try {
        const [pricingResult, promotionsResult, walletResult] =
          await Promise.allSettled([
            getAdvertisementSubscriptionsApi(),
            getAdvertisementPromotionsApi(),
            getMyWalletApi(),
          ]);

        if (!isMounted) return;

        if (pricingResult.status === "rejected") {
          throw pricingResult.reason;
        }

        const data = pricingResult.value || [];
        setSubscriptions(data);

        if (promotionsResult.status === "fulfilled") {
          setPromotionSettings(
            promotionsResult.value || {
              bundles: [],
              launchOffer: null,
              promotionsAvailable: false,
            },
          );
        }

        if (walletResult.status === "fulfilled") {
          setWallet(walletResult.value || null);
        }

        const popular = data.find(
          (item) => item.isMostPopular && item.isSelectable !== false,
        );
        const firstActive =
          popular ||
          data.find(
            (item) => item.status === "ACTIVE" && item.isSelectable !== false,
          ) ||
          data[0];

        if (
          firstActive &&
          !sourceAdvertisement?.category &&
          sourceAdvertisement?.packageType !== "BUNDLE" &&
          !sourceAdvertisement?.bundleCode
        ) {
          setFormData((previous) => ({
            ...previous,
            category: firstActive.category,
            durationDays: getMostPopularDuration(firstActive.pricingTiers),
          }));
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Unable to load advertisement plans",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setIsWalletLoading(false);
        }
      }
    };

    loadPricing();

    return () => {
      isMounted = false;
    };
  }, [
    sourceAdvertisement?.bundleCode,
    sourceAdvertisement?.category,
    sourceAdvertisement?.packageType,
  ]);

  const selectedSubscription = subscriptions.find(
    (item) => item.category === formData.category,
  );

  const selectedPlacement = placements.find(
    (item) => item.category === formData.category,
  );
  const accountCountryIso =
    user?.countryIso || formData.details.countryIso || "BH";
  const selectedBundle = (promotionSettings.bundles || []).find(
    (bundle) => bundle.code === formData.bundleCode,
  );
  const isBundlePackage = formData.packageType === "BUNDLE";
  const isIncludedBundleSlot = isBundleSlot && !isBundlePackage;

  const selectedCurrency = isBundlePackage
    ? selectedBundle?.currency || "BHD"
    : selectedSubscription?.currency || "BHD";
  const taxMeta = isBundlePackage
    ? {
        taxName: selectedBundle?.taxName || "VAT",
        percentage: selectedBundle?.vatEnabled
          ? Number(selectedBundle.vatPercentage || 0)
          : 0,
        label: selectedBundle?.vatEnabled
          ? `${selectedBundle?.taxName || "VAT"} (${Number(selectedBundle.vatPercentage || 0)}%)`
          : selectedBundle?.taxName || "VAT",
      }
    : getTaxMeta(selectedSubscription);
  const isComingSoonCountry =
    subscriptions.length > 0 &&
    subscriptions.every((subscription) => subscription.isSelectable === false);
  const price = isIncludedBundleSlot
    ? 0
    : isBundlePackage
    ? getBundlePrice(selectedBundle)
    : selectedSubscription?.isSelectable === false
      ? null
      : getTierPrice(selectedSubscription?.pricingTiers, formData.durationDays);
  const hasConfiguredPackagePrice = isBundlePackage
    ? hasConfiguredBundlePrice(selectedBundle)
    : Boolean(selectedSubscription) &&
      selectedSubscription.isSelectable !== false &&
      hasConfiguredTierPrice(
        selectedSubscription.pricingTiers,
        formData.durationDays,
      );
  const vat = Number(
    ((Number(price || 0) * taxMeta.percentage) / 100).toFixed(3),
  );
  const total = Number(price || 0) + vat;
  const walletBalance = Number(wallet?.balance || 0);
  const walletCanPay = !isWalletLoading && walletBalance > 0 && total > 0;
  const walletAmountUsed =
    paymentMethod === "wallet" ? Math.min(walletBalance, total) : 0;
  const onlineAmountDue = Math.max(0, total - walletAmountUsed);
  const walletShortfall = Math.max(0, total - walletBalance);
  const progress = Math.round(((step - 1) / (steps.length - 1)) * 100);
  const launchOfferDuration = isBundlePackage
    ? selectedBundle?.baseDurationDays || 30
    : formData.durationDays;
  const launchOfferActive =
    !isBundlePackage &&
    isLaunchOfferActiveForDuration(
      promotionSettings.launchOffer,
      launchOfferDuration,
    );
  const freeAdditionalDays = launchOfferActive
    ? Number(promotionSettings.launchOffer?.freeAdditionalDays || 0)
    : 0;
  const hasSelectedDuration = Boolean(
    isBundlePackage
      ? formData.bundleCode
      : formData.category && formData.durationDays,
  );
  const callPhoneError = validateCountryPhone(
    formData.details.callPhone,
    accountCountryIso,
    "Call phone number",
  );
  const whatsappPhoneError = validateCountryPhone(
    formData.details.whatsappPhone,
    accountCountryIso,
    "WhatsApp number",
  );
  const formDataWithAccountCountry = {
    ...formData,
    details: {
      ...formData.details,
      countryIso: accountCountryIso,
      callPhone: buildPhoneContact(
        accountCountryIso,
        getLocalPhoneDigits(formData.details.callPhone, accountCountryIso),
      ),
      whatsappPhone: buildPhoneContact(
        accountCountryIso,
        getLocalPhoneDigits(formData.details.whatsappPhone, accountCountryIso),
      ),
    },
  };
  const activeBundleSlot = bundleSlots[activeBundleSlotIndex] || bundleSlots[0] || null;
  const completedBundleSlots = bundleSlots.filter(
    (slot) => getSlotMissingFields(slot, accountCountryIso).length === 0,
  ).length;
  const incompleteBundleSlots = isBundlePackage
    ? Math.max(bundleSlots.length - completedBundleSlots, 0)
    : 0;

  useEffect(() => {
    let active = true;

    const hydrateSlots = () => {
      if (!active) return;

    if (!selectedBundle) {
      setBundleSlots([]);
      setActiveBundleSlotIndex(0);
      return;
    }

    setBundleSlots((current) => {
      if (current.length && current.length === createBundleSlots(selectedBundle).length) {
        return current;
      }
      return createBundleSlots(selectedBundle, formData.details);
    });
    setActiveBundleSlotIndex(0);
    };

    queueMicrotask(hydrateSlots);

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBundle?.code]);

  const setDetailsField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      details: {
        ...previous.details,
        [field]: value,
      },
    }));
  };

  const selectIndividualPackage = (category, durationDays) => {
    setFormData((previous) => ({
      ...previous,
      packageType: "INDIVIDUAL",
      bundleCode: "",
      category,
      durationDays,
    }));
  };

  const selectBundlePackage = (bundle) => {
    setBundleSlots(createBundleSlots(bundle, formData.details));
    setActiveBundleSlotIndex(0);
    setFormData((previous) => ({
      ...previous,
      packageType: "BUNDLE",
      bundleCode: bundle.code,
      category: bundle.items?.[0]?.category || previous.category,
      durationDays: bundle.baseDurationDays || 30,
    }));
  };

  const validateStep = () => {
    setErrorMessage("");

    if (step === 1) {
      if (formData.packageType === "BUNDLE") {
        if (!formData.bundleCode || !selectedBundle) {
          setErrorMessage("Please choose a promotion bundle");
          return false;
        }
      } else if (!formData.category) {
        setErrorMessage("Please choose advertisement package");
        return false;
      }
    }

    if (selectedSubscription?.isSelectable === false) {
      setErrorMessage(
        `Advertisements are coming soon in ${selectedSubscription.countryName || "your country"}`,
      );
      return false;
    }

    if (step === 2) {
      const missingDevice = isBundlePackage
        ? null
        : ["desktop", "tablet", "mobile"].find(
            (device) => !formData.creatives[device],
          );

      if (missingDevice) {
        setErrorMessage(`Please upload ${missingDevice} creative`);
        return false;
      }
    }

    if (step === 3) {
      if (isBundlePackage) {
        const firstIncompleteIndex = bundleSlots.findIndex(
          (slot) => getSlotMissingFields(slot, accountCountryIso).length > 0,
        );

        if (firstIncompleteIndex !== -1) {
          setActiveBundleSlotIndex(firstIncompleteIndex);
          setShowBundleIncompletePrompt(true);
          return false;
        }

        return true;
      }

      if (!formData.name.trim()) {
        setErrorMessage("Advertisement name is required");
        return false;
      }

      if (!formData.details.businessName.trim()) {
        setErrorMessage("Business name is required");
        return false;
      }

      if (!formData.details.businessCategoryCode) {
        setErrorMessage("Business category is required");
        return false;
      }

      if (callPhoneError) {
        setErrorMessage(callPhoneError);
        return false;
      }

      if (whatsappPhoneError) {
        setErrorMessage(whatsappPhoneError);
        return false;
      }
    }

    if (step === 4 && !isIncludedBundleSlot && !hasConfiguredPackagePrice) {
      setErrorMessage("Pricing is not configured for this package");
      return false;
    }

    if (step === 5 && paymentMethod === "wallet" && walletBalance <= 0) {
      setErrorMessage("Wallet balance is not available for this payment.");
      return false;
    }

    if (step === 5 && !paymentMethod) {
      setErrorMessage("Please select a payment method.");
      return false;
    }

    return true;
  };

  const goNext = async () => {
    if (!validateStep()) return;

    if (isIncludedBundleSlot && step === 4) {
      try {
        setIsSubmitting(true);
        setErrorMessage("");

        await submitAdvertisementDraftApi(draftId, {
          ...formDataWithAccountCountry,
          paymentMethod: "card",
          useWalletBalance: false,
          currentStep: steps.length,
        });

        setStep(steps.length);
      } catch (error) {
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to submit advertisement",
        );
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    if (step === 5) {
      let redirectStarted = false;

      try {
        setIsSubmitting(true);
        setErrorMessage("");

        const result = isRenewal
          ? await renewAdvertisementApi(renewalAdvertisement._id, {
              ...buildAdvertisementPayload(),
              paymentMethod,
              useWalletBalance: paymentMethod === "wallet",
              currentStep: steps.length,
            })
          : draftId
          ? await submitAdvertisementDraftApi(draftId, {
              ...buildAdvertisementPayload(),
              paymentMethod,
              useWalletBalance: paymentMethod === "wallet",
              currentStep: steps.length,
            })
          : await createAdvertisementApi({
              ...buildAdvertisementPayload(),
              paymentMethod,
              useWalletBalance: paymentMethod === "wallet",
              currentStep: steps.length,
            });

        if (result?.payment?.redirectUrl) {
          // Same-tab Tap handoff prevents popup blockers from trapping live
          // payments after the async advertisement submit request.
          const paymentContext = {
            advertisementId:
              result?.advertisement?._id || result?.payment?.targetId || draftId || "",
            resumeStep: steps.length,
          };
          setPendingPaymentRedirect(result.payment);
          redirectToPaymentUrl(result.payment, paymentContext);
          redirectStarted = true;
          return;
        }

        setStep(steps.length);
      } catch (error) {
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to submit advertisement",
        );
      } finally {
        if (!redirectStarted) {
          setIsSubmitting(false);
        }
      }

      return;
    }

    setStep((current) => Math.min(current + 1, steps.length));
  };

  const fallbackRedirect =
    pendingPaymentRedirect || getPendingPaymentRedirect();

  const goPrevious = () => {
    setErrorMessage("");
    setStep((current) => Math.max(current - 1, minimumStep));
  };

  const setBundleSlotCreative = (slotIndex, device, file) => {
    setBundleSlots((current) =>
      current.map((slot, index) =>
        index === slotIndex
          ? { ...slot, creatives: { ...slot.creatives, [device]: file } }
          : slot,
      ),
    );
  };

  const setBundleSlotField = (slotIndex, field, value) => {
    setBundleSlots((current) =>
      current.map((slot, index) =>
        index === slotIndex ? { ...slot, [field]: value } : slot,
      ),
    );
  };

  const setBundleSlotDetailsField = (slotIndex, field, value) => {
    setBundleSlots((current) =>
      current.map((slot, index) =>
        index === slotIndex
          ? { ...slot, details: { ...slot.details, [field]: value } }
          : slot,
      ),
    );
  };

  const buildBundleSlotPayload = () =>
    isBundlePackage
      ? bundleSlots.map((slot) => ({
          slotIndex: slot.slotIndex,
          category: slot.category,
          name: slot.name,
          redirectTo: slot.redirectTo,
          details: {
            ...slot.details,
            countryIso: accountCountryIso,
            callPhone: buildPhoneContact(
              accountCountryIso,
              getLocalPhoneDigits(slot.details.callPhone, accountCountryIso),
            ),
            whatsappPhone: buildPhoneContact(
              accountCountryIso,
              getLocalPhoneDigits(slot.details.whatsappPhone, accountCountryIso),
            ),
          },
          creatives: slot.creatives,
          isComplete: getSlotMissingFields(slot, accountCountryIso).length === 0,
        }))
      : [];

  const buildAdvertisementPayload = () => ({
    ...formDataWithAccountCountry,
    ...(isBundlePackage
      ? {
          name: selectedBundle?.name || "Promotion Bundle",
          category: selectedBundle?.items?.[0]?.category || formData.category,
          details: {},
          creatives: {},
          bundleSlots: buildBundleSlotPayload(),
        }
      : {}),
  });

  const saveDraft = async () => {
    if (isRenewal) return;

    try {
      setIsSavingDraft(true);
      setErrorMessage("");

      const savedDraft = await saveAdvertisementDraftApi({
        _id: draftId || undefined,
        ...buildAdvertisementPayload(),
        currentStep: Math.min(step, steps.length - 1),
      });

      setDraftId(savedDraft._id);
      onClose?.();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to save advertisement draft",
      );
    } finally {
      setIsSavingDraft(false);
    }
  };

  const setCreative = (device, file) => {
    setFormData((previous) => ({
      ...previous,
      creatives: {
        ...previous.creatives,
        [device]: file,
      },
    }));
  };

  const renderStep = () => {
    if (isLoading) {
      return (
        <div className="flex min-h-[520px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        </div>
      );
    }

    if (isComingSoonCountry) {
      return (
        <div className="flex min-h-[520px] flex-col items-center justify-center text-center">
          <Megaphone size={42} className="text-amber-500" />
          <h2 className="mt-5 text-2xl font-black text-slate-950">
            Advertisements Coming Soon
          </h2>
          <p className="mt-3 max-w-md text-sm font-semibold leading-6 text-slate-500">
            Advertisement plans are not active in{" "}
            {subscriptions[0]?.countryName || "your country"} yet.
          </p>
        </div>
      );
    }

    if (step === 1) {
      const activePlacement = selectedPlacement || placements[0];
      const activeSubscription = subscriptions.find(
        (item) => item.category === activePlacement?.category,
      );
      const activeCurrency = activeSubscription?.currency || selectedCurrency;
      const activeBundles = (promotionSettings.bundles || []).filter(
        (bundle) => bundle.status === "ACTIVE" && bundle.isValidForSale,
      );
      const hasBundles =
        promotionSettings.promotionsAvailable && activeBundles.length > 0;
      const launchOffer = promotionSettings.launchOffer;
      const launchOfferName = getLaunchOfferName(launchOffer);
      const offerDays = Number(launchOffer?.freeAdditionalDays || 0);
      const offerLive = isLaunchOfferActiveForDuration(launchOffer, 30);

      return (
        <div className="space-y-4">
          {/* Heading + CHANGE 1: offer as a compact chip on the same line ---- */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-slate-950">
                Choose where your ad appears
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Pick a placement, then pick how long it runs.
              </p>
            </div>
            {offerLive ? (
              <span className="group relative inline-flex shrink-0">
                <span className="inline-flex cursor-default items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-700">
                  <Megaphone size={13} />
                  {launchOfferName}
                </span>
                <span className="pointer-events-none absolute end-0 top-full z-20 mt-1.5 w-56 scale-95 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[10px] font-medium leading-4 text-white opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                  {launchOffer.description ||
                    `30 days + ${offerDays} days free`}
                  <br />
                  Applies to single placements on a 30-day run. Bundles are
                  excluded.
                </span>
              </span>
            ) : null}
          </div>

          {/* CHANGE 2: segmented control, obviously interactive ------------- */}
          {hasBundles ? (
            <div className="grid grid-cols-2 gap-2 sm:inline-grid sm:grid-cols-[auto_auto]">
              <button
                type="button"
                onClick={() =>
                  selectIndividualPackage(
                    activePlacement.category,
                    getMostPopularDuration(activeSubscription?.pricingTiers),
                  )
                }
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-5 py-2.5 text-xs font-black transition ${
                  !isBundlePackage
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                <Monitor size={14} />
                Single placement
              </button>
              <button
                type="button"
                onClick={() => selectBundlePackage(activeBundles[0])}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-5 py-2.5 text-xs font-black transition ${
                  isBundlePackage
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                Bundles
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    isBundlePackage
                      ? "bg-white/20 text-white"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  Save more
                </span>
              </button>
            </div>
          ) : null}

          {/* ---------------- SINGLE PLACEMENT ---------------- */}
          {!isBundlePackage ? (
            <div className="grid gap-4 lg:grid-cols-[264px_minmax(0,1fr)]">
              <div className="space-y-2">
                {placements.map((placement) => {
                  const subscription = subscriptions.find(
                    (item) => item.category === placement.category,
                  );

                  return (
                    <PlacementOption
                      key={placement.category}
                      placement={placement}
                      price={getTierPrice(subscription?.pricingTiers, 7)}
                      currency={subscription?.currency || selectedCurrency}
                      isSelected={formData.category === placement.category}
                      onSelect={() =>
                        selectIndividualPackage(
                          placement.category,
                          getMostPopularDuration(subscription?.pricingTiers),
                        )
                      }
                    />
                  );
                })}
              </div>

              <div className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm">
                <div className="overflow-hidden rounded-xl bg-slate-50 p-2">
                  <div className="h-[168px] overflow-hidden rounded-lg bg-white ring-1 ring-slate-100">
                    <img
                      src={activePlacement?.previewImageUrl}
                      alt={`${activePlacement?.title} preview`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-slate-950">
                    {activePlacement?.title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${activePlacement?.labelClass}`}
                  >
                    {activePlacement?.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-medium leading-5 text-slate-500">
                  {activePlacement?.description}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    ["desktop", Monitor],
                    ["tablet", Tablet],
                    ["mobile", Smartphone],
                  ].map(([device, Icon]) => (
                    <div
                      key={device}
                      className="rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                        <Icon size={12} />
                        {deviceLabels[device]}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-700">
                        {getDeviceDimensionLabel(activePlacement, device)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* CHANGE 3 — compact duration block */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h4 className="text-sm font-black text-slate-950">
                      How long should it run?
                    </h4>
                    <p className="text-[11px] font-semibold text-slate-400">
                      Longer runs cost less per day
                    </p>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                    {durationOptions.map((days) => (
                      <DurationOption
                        key={days}
                        days={days}
                        price={getTierPrice(
                          activeSubscription?.pricingTiers,
                          days,
                        )}
                        currency={activeCurrency}
                        isSelected={Number(formData.durationDays) === days}
                        isPopular={
                          getMostPopularDuration(
                            activeSubscription?.pricingTiers,
                          ) === days
                        }
                        bonusDays={
                          isLaunchOfferActiveForDuration(launchOffer, days)
                            ? offerDays
                            : 0
                        }
                        onSelect={() =>
                          selectIndividualPackage(
                            activePlacement.category,
                            days,
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* ---------------- BUNDLES ---------------- */}
          {isBundlePackage && hasBundles ? (
            <div className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-base font-black text-slate-950">Bundles</h3>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Bundle prices are based on the 30-day package. {launchOfferName}
                {" "}does not apply to bundles.
              </p>
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {activeBundles.map((bundle) => (
                  <BundleOption
                    key={bundle.code}
                    bundle={bundle}
                    currency={selectedCurrency}
                    isSelected={formData.bundleCode === bundle.code}
                    onSelect={() => selectBundlePackage(bundle)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Mobile recap — side panel is hidden below lg */}
          {hasSelectedDuration && price ? (
            <div className="sticky bottom-0 flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 lg:hidden">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-950">
                  {isBundlePackage
                    ? selectedBundle?.name || "Bundle"
                    : activePlacement?.title}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {launchOfferDuration} days
                  {freeAdditionalDays > 0
                    ? ` + ${freeAdditionalDays} free`
                    : ""}
                </p>
              </div>
              <span className="shrink-0 text-lg font-black text-blue-600">
                {formatCurrency(price, 3, selectedCurrency)}
              </span>
            </div>
          ) : null}
        </div>
      );
    }

    if (step === 2) {
      if (isBundlePackage) {
        const slotPlacement = placements.find(
          (item) => item.category === activeBundleSlot?.category,
        );

        return (
          <div>
            <h2 className="text-xl font-black text-slate-950">
              Upload Bundle Creatives
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Upload creatives for every advertisement included in this bundle.
            </p>
            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
              {bundleSlots.map((slot, index) => {
                const ready = ["desktop", "tablet", "mobile"].every((device) =>
                  hasSlotCreative(slot, device),
                );
                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() => setActiveBundleSlotIndex(index)}
                    className={`shrink-0 rounded-xl border px-4 py-2 text-start text-xs font-bold ${
                      index === activeBundleSlotIndex
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <span className="block">Ad {index + 1}</span>
                    <span className={ready ? "text-emerald-600" : "text-amber-600"}>
                      {slot.categoryLabel} - {ready ? "Creative ready" : "Needs creative"}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeBundleSlot ? (
              <div className="mt-5 grid gap-4 xl:grid-cols-3">
                {["desktop", "tablet", "mobile"].map((device) => (
                  <UploadBox
                    key={device}
                    dimensions={getDeviceDimensionLabel(slotPlacement, device)}
                    file={activeBundleSlot.creatives[device]}
                    label={deviceLabels[device]}
                    onChange={(file) =>
                      setBundleSlotCreative(activeBundleSlotIndex, device, file)
                    }
                  />
                ))}
              </div>
            ) : null}
          </div>
        );
      }

      return (
        <div>
          <h2 className="text-xl font-black text-slate-950">
            Upload Your Creative
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Upload the banner image that will be displayed in your chosen
            placement.
          </p>
          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            <UploadBox
              dimensions={getDeviceDimensionLabel(selectedPlacement, "desktop")}
              file={formData.creatives.desktop}
              label="Desktop"
              onChange={(file) => setCreative("desktop", file)}
            />
            <UploadBox
              dimensions={getDeviceDimensionLabel(selectedPlacement, "tablet")}
              file={formData.creatives.tablet}
              label="Tablet"
              onChange={(file) => setCreative("tablet", file)}
            />
            <UploadBox
              dimensions={getDeviceDimensionLabel(selectedPlacement, "mobile")}
              file={formData.creatives.mobile}
              label="Mobile"
              onChange={(file) => setCreative("mobile", file)}
            />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {[
              [
                "Use high-resolution images",
                "Minimum 150 DPI for crisp display",
              ],
               [
                "Highlight your offer",
                "Tell customers what you offer and why they should choose you",
              ],
              [
                "Add a clear call-to-action",
                "“Learn More”/ “Contact Us” / “Get a Quote” works well",
              ],
              [
                "Keep text minimal and bold",
                "Large readable text performs significantly better",
              ],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-bold text-slate-950">{title}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (step === 3) {
      if (isBundlePackage) {
        return (
          <div>
            <h2 className="text-xl font-black text-slate-950">
              Bundle Advertisement Settings
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Add separate campaign details for every advertisement in the bundle.
            </p>
            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
              {bundleSlots.map((slot, index) => {
                const missing = getSlotMissingFields(slot, accountCountryIso);
                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() => setActiveBundleSlotIndex(index)}
                    className={`shrink-0 rounded-xl border px-4 py-2 text-start text-xs font-bold ${
                      index === activeBundleSlotIndex
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <span className="block">Ad {index + 1}</span>
                    <span className={missing.length ? "text-amber-600" : "text-emerald-600"}>
                      {slot.categoryLabel} - {missing.length ? "Pending" : "Complete"}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeBundleSlot ? (
              <div className="mt-5 space-y-5">
                <label className="block">
                  <span className="text-sm font-bold text-slate-950">
                    Advertisement Name <span className="text-red-500">*</span>
                  </span>
                  <input
                    value={activeBundleSlot.name}
                    onChange={(event) =>
                      setBundleSlotField(activeBundleSlotIndex, "name", event.target.value)
                    }
                    placeholder="e.g. ABC Auto Care"
                    className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
                  />
                </label>
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-bold text-slate-950">
                      Business Name <span className="text-red-500">*</span>
                    </span>
                    <input
                      value={activeBundleSlot.details.businessName}
                      onChange={(event) =>
                        setBundleSlotDetailsField(activeBundleSlotIndex, "businessName", event.target.value)
                      }
                      placeholder="e.g. ABC Auto Care"
                      className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold text-slate-950">
                      Business Category <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={activeBundleSlot.details.businessCategoryCode}
                      onChange={(event) =>
                        setBundleSlotDetailsField(activeBundleSlotIndex, "businessCategoryCode", event.target.value)
                      }
                      className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
                    >
                      <option value="">Select business category</option>
                      {businessCategoryOptions.map((category) => (
                        <option key={category.code} value={category.code}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <LockedCountryPhoneField
                    countryIso={accountCountryIso}
                    error={activeBundleSlot.details.callPhone ? validateCountryPhone(activeBundleSlot.details.callPhone, accountCountryIso, "Call phone number") : ""}
                    value={activeBundleSlot.details.callPhone}
                    onChange={(value) =>
                      setBundleSlotDetailsField(activeBundleSlotIndex, "callPhone", value)
                    }
                  />
                  <LockedCountryPhoneField
                    countryIso={accountCountryIso}
                    error={activeBundleSlot.details.whatsappPhone ? validateCountryPhone(activeBundleSlot.details.whatsappPhone, accountCountryIso, "WhatsApp number") : ""}
                    value={activeBundleSlot.details.whatsappPhone}
                    onChange={(value) =>
                      setBundleSlotDetailsField(activeBundleSlotIndex, "whatsappPhone", value)
                    }
                  />
                </div>
              </div>
            ) : null}
          </div>
        );
      }

      return (
        <div>
          <h2 className="text-xl font-black text-slate-950">
            Advertisement Settings
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Configure the details for your advertisement campaign.
          </p>
          <div className="mt-5 space-y-5">
            <label className="block">
              <span className="text-sm font-bold text-slate-950">
                Advertisement Name <span className="text-red-500">*</span>
              </span>
              <input
                value={formData.name}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="e.g. ABC Auto Care"
                className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
              />
            </label>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-bold text-slate-950">
                  Business Name <span className="text-red-500">*</span>
                </span>
                <input
                  value={formData.details.businessName}
                  onChange={(event) =>
                    setDetailsField("businessName", event.target.value)
                  }
                  placeholder="e.g. ABC Auto Care"
                  className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold text-slate-950">
                  Business Category <span className="text-red-500">*</span>
                </span>
                <select
                  value={formData.details.businessCategoryCode}
                  onChange={(event) =>
                    setDetailsField("businessCategoryCode", event.target.value)
                  }
                  className="mt-3 h-14 w-full rounded-2xl border border-slate-200 px-5 text-base font-medium text-slate-950 outline-none focus:border-blue-400"
                >
                  <option value="">Select business category</option>
                  {businessCategoryOptions.map((category) => (
                    <option key={category.code} value={category.code}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-bold text-slate-950">
                  Call Number <span className="text-red-500">*</span>
                </span>
                <div className="mt-3">
                  <LockedCountryPhoneField
                    countryIso={accountCountryIso}
                    error={formData.details.callPhone ? callPhoneError : ""}
                    value={formData.details.callPhone}
                    onChange={(value) => setDetailsField("callPhone", value)}
                  />
                </div>
              </label>
              <label className="block">
                <span className="text-sm font-bold text-slate-950">
                  WhatsApp Number <span className="text-red-500">*</span>
                </span>
                <div className="mt-3">
                  <LockedCountryPhoneField
                    countryIso={accountCountryIso}
                    error={formData.details.whatsappPhone ? whatsappPhoneError : ""}
                    value={formData.details.whatsappPhone}
                    onChange={(value) => setDetailsField("whatsappPhone", value)}
                  />
                </div>
              </label>
            </div>
          </div>
        </div>
      );
    }

    if (step === 4) {
      return (
        <div>
          <h2 className="text-xl font-black text-slate-950">
            Review Your Advertisement
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {isIncludedBundleSlot
              ? "This advertisement slot is included in your promotion bundle. Submit it for admin review when the details are ready."
              : "Review all details and see exactly how your ad will appear on GulfInCart."}
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              [
                isBundlePackage ? "Bundle" : "Placement",
                isBundlePackage
                  ? selectedBundle?.name || "-"
                  : selectedPlacement?.title || "-",
              ],
              ["Duration", `${launchOfferDuration} Days`],
              ...(freeAdditionalDays > 0
                ? [
                    [
                      "Launch Offer",
                      `${freeAdditionalDays} Days Free`,
                    ],
                  ]
                : []),
              ...(isBundlePackage
                ? [
                    ["Advertisements", `${completedBundleSlots}/${bundleSlots.length} complete`],
                    ["Remaining", incompleteBundleSlots],
                  ]
                : []),
              [
                "Total",
                isIncludedBundleSlot
                  ? "Included in bundle"
                  : formatCurrency(total, 3, selectedCurrency),
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200 p-5"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  {label}
                </p>
                <p
                  className={`mt-2 font-black ${label === "Total" ? "text-blue-600" : "text-slate-950"}`}
                >
                  {value}
                </p>
              </div>
            ))}
          </div>
          {isBundlePackage ? (
            <div className="mt-5 rounded-2xl border border-slate-200 p-4">
              <h3 className="text-base font-black text-slate-950">
                Bundle Advertisements
              </h3>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {bundleSlots.map((slot, index) => {
                  const missing = getSlotMissingFields(slot, accountCountryIso);
                  return (
                    <div key={slot.slotIndex} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-black text-slate-950">
                          Ad {index + 1}: {slot.categoryLabel}
                        </p>
                        <span className={`rounded-full px-2 py-1 text-[11px] font-black ${
                          missing.length ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                        }`}>
                          {missing.length ? "Missing" : "Ready"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {slot.name || "Untitled advertisement"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
          <div className="mt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-950">
                Live Placement Preview
              </h3>
              <div className="rounded-xl bg-slate-100 p-1 text-xs font-bold text-slate-500">
                {[
                  ["desktop", "Desktop", Monitor],
                  ["tablet", "Tablet", Tablet],
                  ["mobile", "Mobile", Smartphone],
                ].map(([device, label, Icon]) => (
                  <button
                    key={device}
                    type="button"
                    onClick={() => setPreviewDevice(device)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 ${
                      previewDevice === device
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-500"
                    }`}
                  >
                    <Icon size={13} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <PlacementCreativePreview
                contactDetails={formData.details}
                device={previewDevice}
                file={formData.creatives[previewDevice]}
                placement={selectedPlacement}
              />
            </div>
            <p className="mt-2 text-center text-xs font-medium text-slate-400">
              Showing {selectedPlacement?.title || "Advertisement"} preview -{" "}
              {deviceLabels[previewDevice]}{" "}
              {getDeviceDimensionLabel(selectedPlacement, previewDevice)}
            </p>
          </div>
          <div className="mt-4 rounded-2xl border border-slate-200">
            <h3 className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-black text-slate-950">
              Campaign Details
            </h3>
            <div className="grid gap-x-8 gap-y-2 p-4 text-xs md:grid-cols-2">
              {[
                ["Ad Name", formData.name || "-"],
                ["Campaign Duration", `${launchOfferDuration} Days`],
                ...(freeAdditionalDays > 0
                  ? [
                      [
                        "Launch Offer",
                        `${freeAdditionalDays} Days Free`,
                      ],
                    ]
                  : []),
                ["Start Date", "Begins after admin approval"],
                ["End Date", "Automatically calculated from activation date"],
                [
                  isBundlePackage ? "Bundle" : "Placement",
                  isBundlePackage
                    ? selectedBundle?.name || "-"
                    : selectedPlacement?.title || "-",
                ],
                [
                  `${deviceLabels[previewDevice]} Dimensions`,
                  getDeviceDimensionLabel(selectedPlacement, previewDevice),
                ],
                [
                  "Desktop",
                  getDeviceDimensionLabel(selectedPlacement, "desktop"),
                ],
                [
                  "Tablet",
                  getDeviceDimensionLabel(selectedPlacement, "tablet"),
                ],
                [
                  "Mobile",
                  getDeviceDimensionLabel(selectedPlacement, "mobile"),
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between border-b border-slate-100 py-2"
                >
                  <span className="text-slate-500">{label}</span>
                  <span className="font-bold text-slate-950">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (step === 5) {
      return (
        <div>
          <h2 className="text-xl font-black text-slate-950">Payment Summary</h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Review your order and submit your advertisement for admin review.
          </p>
          <div className="mt-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <h3 className="flex items-center gap-3 font-black text-slate-950">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <FileText size={18} />
                </span>
                Invoice Preview
              </h3>
              <span className="text-sm font-medium text-slate-400">
                #INV-2026-54821
              </span>
            </div>
            <div className="space-y-4 p-6">
              {[
                ["Advertisement", formData?.name || "-"],
                [
                  isBundlePackage ? "Bundle" : "Placement",
                  isBundlePackage
                    ? selectedBundle?.name || "-"
                    : selectedPlacement?.title || "-",
                ],
                ["Duration", `${launchOfferDuration} Days`],
                ...(freeAdditionalDays > 0
                  ? [
                      [
                        getLaunchOfferName(promotionSettings.launchOffer),
                        `+ ${freeAdditionalDays} Days Free`,
                      ],
                    ]
                  : []),
                ...(isBundlePackage
                  ? [
                      ["Advertisements", `${completedBundleSlots}/${bundleSlots.length} complete`],
                      [
                        "Original Price",
                        formatCurrency(
                          selectedBundle?.originalPrice,
                          3,
                          selectedCurrency,
                        ),
                      ],
                      [
                        "Savings",
                        formatCurrency(
                          selectedBundle?.savings,
                          3,
                          selectedCurrency,
                        ),
                      ],
                    ]
                  : []),
                ["Base Price", formatCurrency(price, 3, selectedCurrency)],
                [taxMeta.label, formatCurrency(vat, 3, selectedCurrency)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between border-b border-slate-100 pb-3 text-base"
                >
                  <span className="text-slate-500">{label}</span>
                  <span className="font-bold text-slate-950">{value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2">
                <span className="text-lg font-black text-slate-950">
                  Total Due
                </span>
                <span className="text-3xl font-black text-blue-600">
                  {formatCurrency(total, 3, selectedCurrency)}
                </span>
              </div>
              {paymentMethod === "wallet" ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-600">
                      Wallet will be used
                    </span>
                    <span className="font-black text-blue-700">
                      - {formatCurrency(walletAmountUsed, 3, selectedCurrency)}
                    </span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="font-medium text-slate-600">
                      Pay remaining online
                    </span>
                    <span className="font-black text-slate-950">
                      {formatCurrency(onlineAmountDue, 3, selectedCurrency)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <h3 className="mt-7 font-black text-slate-950">Payment Method</h3>
          <div className="mt-4 space-y-3">
            {[
              {
                value: "card",
                title: "Credit / Debit Card",
                disabled: false,
              },
              {
                value: "wallet",
                title: "GulfInCart Wallet",
                text: isWalletLoading
                  ? "Checking wallet balance..."
                  : walletCanPay
                    ? walletShortfall > 0
                      ? `Use ${formatCurrency(Math.min(walletBalance, total), 3, selectedCurrency)}, pay ${formatCurrency(walletShortfall, 3, selectedCurrency)} by card`
                      : `Available: ${formatCurrency(walletBalance, 3, selectedCurrency)}`
                    : `Available: ${formatCurrency(walletBalance, 3, selectedCurrency)}`,
                disabled: isWalletLoading || walletBalance <= 0,
              },
              {
                value: "bank",
                title: "Bank Transfer",
                text: "Manual bank payment is not enabled yet",
                disabled: true,
              },
            ].map(({ value, title, text, disabled }) => (
              <button
                key={value}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (!disabled) {
                    setPaymentMethod(value);
                  }
                }}
                className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-start ${
                  disabled
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-55 blur-[0.2px]"
                    : paymentMethod === value
                      ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                      : "border-slate-200 bg-white"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-blue-600">
                  <Wallet size={20} />
                </span>
                <span className="flex-1">
                  <span className="block font-black text-slate-950">
                    {title}
                  </span>
                  <span className="mt-1 block text-sm font-medium text-slate-500">
                    {text}
                  </span>
                </span>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                    paymentMethod === value
                      ? "border-blue-600 bg-blue-600"
                      : "border-slate-200"
                  }`}
                >
                  {paymentMethod === value ? (
                    <span className="h-2 w-2 rounded-full bg-white" />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-700">
            <Shield size={18} />
            Your payment is secured with 256-bit encryption. GulfInCart never
            stores card details.
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-[460px] flex-col items-center justify-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 text-emerald-500">
          <Check size={54} strokeWidth={2.5} />
        </div>
        <h2 className="mt-8 text-3xl font-black text-slate-950">
          Advertisement Submitted!
        </h2>
        <p className="mt-4 max-w-md text-lg font-medium leading-8 text-slate-500">
          Your advertisement has been submitted for admin review. You will
          receive a notification once it is approved and goes live.
        </p>
        <div className="mt-10 w-full max-w-lg rounded-2xl border border-blue-100 bg-blue-50 p-6 text-start">
          <h3 className="text-center font-black text-blue-600">
            What happens next?
          </h3>
          {[
            "Admin reviews your creative for policy compliance",
            "You receive an email confirmation once approved",
            "Your ad goes live on the selected placement",
            "Track performance in My Advertisements",
          ].map((item, index) => (
            <div
              key={item}
              className="mt-3 flex items-center gap-4 text-sm font-medium text-slate-600"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {index + 1}
              </span>
              {item}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-2 py-2 sm:px-4 sm:py-3">
      <div className="relative flex max-h-[calc(100dvh-16px)] min-h-0 w-full max-w-[1040px] flex-col overflow-hidden rounded-xl bg-white text-[13px] shadow-2xl sm:max-h-[90dvh] sm:rounded-[20px]">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 lg:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Megaphone size={18} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-black text-slate-950">
                {isRenewal
                  ? "Renew Advertisement"
                  : draftId
                    ? "Continue Advertisement"
                    : "Create Advertisement"}
              </h1>
              <p className="truncate text-xs font-medium text-slate-500">
                Step {step} of {steps.length} - {steps[step - 1]}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-5">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="h-1.5 w-28 rounded-full bg-slate-100">
                <span
                  className="block h-full rounded-full bg-blue-600"
                  style={{ width: `${progress}%` }}
                />
              </span>
              <span className="text-xs font-bold text-slate-500">
                {progress}%
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
              aria-label="Close advertisement wizard"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <WizardProgress currentStep={step} />

        {errorMessage ? (
          <div className="border-b border-red-100 bg-red-50 px-8 py-2 text-sm font-semibold text-red-600">
            {errorMessage}
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-y-auto px-4 py-3 pb-6 lg:px-5">
            {renderStep()}
          </main>
          {step < steps.length ? (
            <SummaryPanel
              placement={selectedPlacement}
              durationDays={launchOfferDuration}
              price={price}
              hasSelectedDuration={hasSelectedDuration}
              currency={selectedCurrency}
              taxMeta={taxMeta}
              packageType={formData.packageType}
              selectedBundle={selectedBundle}
              freeAdditionalDays={freeAdditionalDays}
            />
          ) : null}
        </div>

        <footer className="shrink-0 border-t border-slate-100 px-4 py-2.5 lg:px-5">
          <div className="grid grid-cols-2 items-center gap-2 md:grid-cols-[1fr_auto_1fr]">
          <button
            type="button"
            onClick={goPrevious}
            disabled={step <= minimumStep || isSubmitting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-500 disabled:opacity-40 sm:px-5 md:justify-start"
          >
            <ArrowLeft size={17} />
            Previous
          </button>
          <button
            type="button"
            onClick={saveDraft}
            disabled={isRenewal || isSubmitting || isSavingDraft || step === steps.length}
            className={`hidden h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-xs font-bold text-slate-500 disabled:opacity-40 md:inline-flex ${
              isRenewal ? "md:hidden" : ""
            }`}
          >
            <FileText size={17} />
            {isSavingDraft ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            onClick={step === steps.length ? onClose : goNext}
            disabled={isSubmitting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60 sm:px-5 md:justify-self-end"
          >
            {isSubmitting
              ? "Submitting..."
              : isIncludedBundleSlot && step === 4
                ? "Submit for Review"
                : step === 5
                ? "Submit & Pay"
                : step === steps.length
                  ? "Go to My Ads"
                  : "Next"}
            <ArrowRight size={17} />
          </button>
          </div>
          {/* {fallbackRedirect?.redirectUrl && step === 5 ? (
            <button
              type="button"
              onClick={() => redirectToPaymentUrl(fallbackRedirect)}
              className="text-xs font-bold text-blue-600 underline"
            >
              Payment window didn&apos;t open? Continue here
            </button>
          ) : null} */}
        </footer>
        {showBundleIncompletePrompt ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/50 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-black text-slate-950">
                Bundle advertisements incomplete
              </h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
                Some bundle advertisements are incomplete. Fill them now, or continue and complete the remaining paid slots later from My Advertisements.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowBundleIncompletePrompt(false);
                    setStep(4);
                  }}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-black text-slate-700"
                >
                  Continue Later
                </button>
                <button
                  type="button"
                  onClick={() => setShowBundleIncompletePrompt(false)}
                  className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-black text-white"
                >
                  Fill Missing Details
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const PlacementOption = ({
  placement,
  price,
  currency,
  isSelected,
  onSelect,
}) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={isSelected}
    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-start transition ${
      isSelected
        ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
        : "border-slate-200 bg-white hover:border-blue-200"
    }`}
  >
    <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-50 ring-1 ring-slate-100">
      <img
        src={placement.previewImageUrl}
        alt=""
        className="h-full w-full object-cover"
      />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-black text-slate-950">
        {placement.title}
      </span>
      <span
        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${placement.labelClass}`}
      >
        {placement.label}
      </span>
      <span className="mt-1 block text-xs font-semibold text-slate-500">
        from {formatCurrency(price, 3, currency)}
      </span>
    </span>
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        isSelected
          ? "border-blue-600 bg-blue-600 text-white"
          : "border-slate-200"
      }`}
    >
      {isSelected ? <Check size={12} strokeWidth={4} /> : null}
    </span>
  </button>
);

const DurationOption = ({
  days,
  price,
  currency,
  isSelected,
  isPopular,
  bonusDays,
  onSelect,
}) => {
  const perDay = days ? Number(price || 0) / days : 0;
 
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`w-full rounded-xl relative border px-3 py-2 text-start transition ${
        isSelected
          ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
          : "border-slate-200 bg-white hover:border-blue-300"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
              isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300"
            }`}
          >
            {isSelected ? <Check size={10} strokeWidth={4} /> : null}
          </span>
          <span className="text-xs font-black text-slate-950">{days} days</span>
        </span>
        <span className="text-xs font-black text-blue-600">
          {formatCurrency(price, 3, currency)}
        </span>
      </span>
      <span className="mt-1.5 flex items-center justify-between gap-2 ps-6">
        <span className="text-[10px] font-semibold text-slate-400">
          {formatCurrency(perDay, 3, currency)} / day
        </span>
        {isPopular || bonusDays > 0 ? (
          <span className="flex items-center absolute  top-0 gap-1">
            {isPopular ? (
              <span className="rounded-full bg-pink-100 px-1.5 py-0.5 text-[10px]  absolute -end-5 font-semibold leading-none text-pink-600">
                Popular
              </span>
            ) : null}
            {bonusDays > 0 ? (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold absolute -end-30 leading-none text-emerald-700">
                +{bonusDays} free
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    </button>
  );
};

/* ---------------------------------------------------------------
 * 3) Bundle card (same data, lives behind its own tab now)
 * ------------------------------------------------------------- */
const BundleOption = ({ bundle, currency, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={isSelected}
    className={`relative rounded-2xl border p-4 text-start transition ${
      isSelected
        ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
        : "border-slate-200 bg-white hover:border-blue-200"
  }`}
  >
    {bundle.isBestValue ? (
      <span className="absolute end-3 top-3 rounded-full bg-orange-500 px-2 py-1 text-[10px] font-black text-white">
        Best value
      </span>
    ) : null}
    <h4 className="pe-20 text-sm font-black text-slate-950">{bundle.name}</h4>
    <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5">
      {(bundle.items || []).map((item) => (
        <div key={item.category} className="flex justify-between text-xs">
          <span className="font-semibold text-slate-600">
            {item.categoryLabel}
          </span>
          <span className="font-black text-slate-900">x{item.quantity}</span>
        </div>
      ))}
    </div>
    <div className="mt-4 flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold text-slate-400 line-through">
          {formatCurrency(bundle.originalPrice, 3, bundle.currency || currency)}
        </p>
        <p className="text-xl font-black text-blue-600">
          {formatCurrency(bundle.bundlePrice, 3, bundle.currency || currency)}
        </p>
        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
          {bundle.baseDurationDays || 30} days
        </p>
      </div>
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
        Save {formatCurrency(bundle.savings, 3, bundle.currency || currency)}
      </span>
    </div>
  </button>
);

export default AdCreationWizard;
