"use client";

import { useState } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";

import { getServiceCountryCurrencyByName } from "@/constants/serviceLocations";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import {
  planCardTitleClass,
  planLabelTextClass,
} from "@/modules/subscription/components/PlanTypography";

const resolveListingCurrency = (listing) =>
  listing?.planLimitsSnapshot?.currencySnapshot ||
  listing?.pricing?.currency ||
  listing?.addOns?.find((addOn) => addOn.currencySnapshot || addOn.currency)
    ?.currencySnapshot ||
  listing?.addOns?.find((addOn) => addOn.currencySnapshot || addOn.currency)
    ?.currency ||
  getServiceCountryCurrencyByName(listing?.location?.country);

const formatMoney = (value, currency, decimals = 2) =>
  `${currency} ${Number(value || 0).toFixed(decimals)}`;

const OrderSummary = ({ listing, mobileDocked = false }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const categoryLabel = listing?.category?.name || listing?.categoryName || "—";
  const listingTypeLabel = listing?.listingType
    ? listing.listingType === "SALE"
      ? "For Sale"
      : "For Rent"
    : "—";
  const planName = listing?.planLimitsSnapshot?.planNameSnapshot || "—";
  const snapshot = listing?.planLimitsSnapshot;
  const isSpecialNumber = listing?.category?.vehicleFormType === "SPECIAL_NUMBER";
  const currency = resolveListingCurrency(listing);
  const listingFee = snapshot?.basePriceSnapshot ?? snapshot?.priceSnapshot;
  const listingTax = snapshot?.vatAmountSnapshot || 0;
  const listingTotal = snapshot?.finalPriceSnapshot ?? (listingFee || 0) + listingTax;
  const taxLabel = `${snapshot?.taxNameSnapshot || "VAT"} (${Number(
    snapshot?.vatPercentageSnapshot || 0
  )}%)`;
  const isCorePlanCovered = Boolean(listing?.subscriptionUsed || listing?.listingPlanPurchase);

  const addOnsDueTotal = (listing?.addOns || []).reduce(
    (sum, addOn) =>
      sum +
      (addOn.subscriptionId
        ? 0
        : addOn.finalPriceSnapshot ?? addOn.priceSnapshot ?? 0),
    0
  );

  const amountDue = (isCorePlanCovered ? 0 : listingTotal || 0) + addOnsDueTotal;

  const includedFeatures = [];

  if (listing?.planLimitsSnapshot) {
    const snapshot = listing.planLimitsSnapshot;

    if (snapshot.listingDurationSnapshot) {
      includedFeatures.push(`${snapshot.listingDurationSnapshot} Listing`);
    }
    if (snapshot.maxPhotosSnapshot) {
      includedFeatures.push(`Up to ${snapshot.maxPhotosSnapshot} Photos`);
    }
    if (snapshot.maxVideosSnapshot) {
      includedFeatures.push(
        isSpecialNumber
          ? `${snapshot.maxVideosSnapshot} Video${snapshot.maxVideosSnapshot > 1 ? "s" : ""}`
          : `${snapshot.maxVideosSnapshot} Vehicle Video${
              snapshot.maxVideosSnapshot > 1 ? "s" : ""
            }`
      );
    }

    // TODO: field names unconfirmed — wire these up once the snapshot shape
    // for these two perks is known. Left as safe no-ops until then.
    if (snapshot.higherVisibilitySnapshot) {
      includedFeatures.push("Higher Visibility");
    }
    if (snapshot.isFeaturedSnapshot) {
      includedFeatures.push("Featured Listing");
    }
  }

  const summaryDetails = (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className={planCardTitleClass}>Order Summary</p>

      <div className="mt-3 space-y-1.5 text-xs">
        <div className="flex items-start justify-between gap-2">
          <span className={planLabelTextClass}>Category</span>
          <span className="text-right font-medium text-slate-800">{categoryLabel}</span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className={planLabelTextClass}>Listing Type</span>
          <span className="text-right font-medium text-slate-800">{listingTypeLabel}</span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className={planLabelTextClass}>Plan</span>
          <span className="text-right font-medium text-slate-800">{planName}</span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <span className={planLabelTextClass}>Listing Fee</span>
          <span className="text-right font-medium text-slate-800">
            {listingFee !== undefined && listingFee !== null
              ? `${isCorePlanCovered ? "Covered · " : ""}${formatMoney(listingFee, currency)}`
              : "—"}
          </span>
        </div>

        {snapshot?.vatEnabledSnapshot ? (
          <div className="flex items-start justify-between gap-2 text-[11px] text-slate-500">
            <span>{taxLabel}</span>
            <span className="shrink-0 text-right">{formatMoney(listingTax, currency)}</span>
          </div>
        ) : null}

        {listing?.addOns?.map((addOn) => (
          <div
            key={addOn.subscriptionId || addOn.planId || addOn.planNameSnapshot}
            className="flex flex-wrap items-start justify-between gap-2 text-[11px] text-slate-500"
          >
            <span className="min-w-0">+ {addOn.planNameSnapshot}</span>
            <span className="shrink-0 text-right">
              {addOn.subscriptionId ? "Covered · " : ""}
              {formatMoney(
                addOn.basePriceSnapshot ?? addOn.priceSnapshot ?? 0,
                addOn.currencySnapshot || addOn.currency || currency
              )}
            </span>
            {addOn.vatEnabledSnapshot ? (
              <span className="basis-full text-right text-[10px] text-slate-400">
                {addOn.taxNameSnapshot || "VAT"} ({Number(addOn.vatPercentageSnapshot || 0)}%):{" "}
                {formatMoney(
                  addOn.vatAmountSnapshot || 0,
                  addOn.currencySnapshot || addOn.currency || currency
                )}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-2.5 border-t border-slate-100 pt-2.5">
        <div className="flex items-start justify-between gap-2">
          <span className={planCardTitleClass}>Total</span>
          <PlanPriceText as="span" size="sm" tone="accent" className="text-right">
            {formatMoney(amountDue, currency)}
          </PlanPriceText>
        </div>
      </div>
    </div>
  );

  const secureListing = (
    <div className="mt-3 rounded-lg border border-emerald-100 bg-emerald-50 p-3">
      <div className="flex items-center gap-1.5">
        <ShieldCheck size={15} className="text-emerald-600" />
        <p className="text-xs font-semibold text-emerald-800">
          Secure Listing
        </p>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-emerald-700">
        Your listing is protected by GulfInCart&apos;s verification process.
      </p>
    </div>
  );

  const includedFeaturesList = includedFeatures.length > 0 ? (
    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        Included in {planName}
      </p>
      <ul className="mt-2 space-y-1">
        {includedFeatures.map((feature) => (
          <li
            key={feature}
            className="flex items-center gap-1.5 text-[11px] text-slate-600"
          >
            <span className="text-emerald-600">✓</span>
            {feature}
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  if (mobileDocked) {
    return (
      <div className="relative w-full">
        {isMobileOpen && (
          <div className="absolute inset-x-0 bottom-full mb-2 max-h-[min(62dvh,430px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-950/25">
            {summaryDetails}
            {secureListing}
            {includedFeaturesList}
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsMobileOpen((previous) => !previous)}
          className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left shadow-lg shadow-slate-950/10 @5xl:hidden"
        >
          <span>
            <span className="block text-xs font-semibold text-slate-900">
              Order Summary
            </span>
            <PlanPriceText as="span" size="xs" tone="accent" className="mt-0.5 block">
              {formatMoney(amountDue, currency)}
            </PlanPriceText>
          </span>
          <ChevronDown
            size={16}
            className={`shrink-0 text-slate-400 transition-transform ${
              isMobileOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>
    );
  }

  return (
    <div className="static mt-2 w-full shrink-0 @5xl:sticky @5xl:top-4 @5xl:mt-0 @5xl:w-60 @5xl:self-start">
      <button
        type="button"
        onClick={() => setIsMobileOpen((previous) => !previous)}
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3 text-left sm:hidden"
      >
        <span>
          <span className="block text-xs font-semibold text-slate-900">
            Order Summary
          </span>
          <PlanPriceText as="span" size="xs" tone="accent" className="mt-0.5 block">
            {formatMoney(amountDue, currency)}
          </PlanPriceText>
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform ${
            isMobileOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <div className={`${isMobileOpen ? "mt-2 block" : "hidden"} sm:mt-0 sm:block`}>
        {summaryDetails}
      </div>

      <div className={`${isMobileOpen ? "block" : "hidden"} sm:block`}>
        {secureListing}
      </div>

      {includedFeatures.length > 0 && (
        <div className={`${isMobileOpen ? "block" : "hidden"} sm:block`}>
          {includedFeaturesList}
        </div>
      )}
    </div>
  );
};

export default OrderSummary;
