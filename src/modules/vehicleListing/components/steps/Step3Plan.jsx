"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Crown,
  Home,
  Image as ImageIcon,
  Loader2,
  LockKeyhole,
  MessageCircle,
  Rocket,
  Send,
  SignalHigh,
  Star,
  Tag,
  Video,
} from "lucide-react";

import { useListingWizard } from "../../context/ListingWizardContext";
import { getPlansByCategoryApi } from "@/modules/subscription/api/subscriptionApi";
import {
  getFreeListingEligibilityApi,
  getUsableSubscriptionsApi,
} from "@/modules/subscription/api/userSubscriptionApi";
import { mapCatalogCategoryToSubscriptionCategory } from "../../config/subscriptionCategoryMap";
import WizardFooterNav from "../WizardFooterNav";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import {
  PlanSectionDescription,
  PlanSectionHeading,
  planBodyTextClass,
  planCardTitleClass,
  planChipTextClass,
  planLabelTextClass,
} from "@/modules/subscription/components/PlanTypography";

const formatPrice = (value, currency = "BHD") => {
  if (value === null || value === undefined) return "Coming Soon";
  return `${currency} ${Number(value || 0).toFixed(2)}`;
};

const getDurationDays = (plan) => {
  const value = plan?.listingDuration || plan?.pricingTiers?.[0]?.durationDays || "";
  const match = String(value).match(/\d+/);
  return match ? `${match[0]} Days` : "—";
};

const getPlanBasePrice = (plan) =>
  plan?.basePrice ?? plan?.pricingTiers?.[0]?.basePrice ?? plan?.pricingTiers?.[0]?.price ?? 0;

const getPlanTotalPrice = (plan) =>
  plan?.finalPrice ?? plan?.pricingTiers?.[0]?.finalPrice ?? getPlanBasePrice(plan);

const getPlanTaxAmount = (plan) =>
  plan?.vatAmount ?? plan?.pricingTiers?.[0]?.vatAmount ?? 0;

const PLAN_ORDER = {
  free: 1,
  basic: 2,
  standard: 3,
  premium: 4,
};

const getPlanOrder = (plan) => {
  const name = String(plan?.planName || "").trim().toLowerCase();
  return PLAN_ORDER[name] || Number(plan?.displayOrder || 99);
};

const getVatLabel = (plan) => {
  const taxName = plan?.taxName || plan?.pricingTiers?.[0]?.taxName || "VAT";
  return plan?.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`;
};

const buildPlanPreview = (plan) => {
  if (!plan) return null;
  return {
    planId: plan._id,
    planNameSnapshot: plan.planName,
    listingDurationSnapshot: plan.listingDuration,
    maxPhotosSnapshot: plan.maxPhotos,
    maxVideosSnapshot: plan.maxVideos,
    currencySnapshot: plan.currency,
    priceSnapshot: getPlanBasePrice(plan),
    basePriceSnapshot: getPlanBasePrice(plan),
    vatEnabledSnapshot: Boolean(plan.vatEnabled),
    vatPercentageSnapshot: plan.vatPercentage ?? plan.pricingTiers?.[0]?.vatPercentage ?? 0,
    vatAmountSnapshot: getPlanTaxAmount(plan),
    taxNameSnapshot: plan.taxName || plan.pricingTiers?.[0]?.taxName || "VAT",
    finalPriceSnapshot: getPlanTotalPrice(plan),
  };
};

const buildAddOnPreview = (plan) => ({
  planId: plan._id,
  planNameSnapshot: plan.planName,
  currencySnapshot: plan.currency,
  priceSnapshot: getPlanTotalPrice(plan),
  basePriceSnapshot: getPlanBasePrice(plan),
  vatEnabledSnapshot: Boolean(plan.vatEnabled),
  vatPercentageSnapshot: plan.vatPercentage ?? plan.pricingTiers?.[0]?.vatPercentage ?? 0,
  taxNameSnapshot: plan.taxName || plan.pricingTiers?.[0]?.taxName || "VAT",
  vatAmountSnapshot: getPlanTaxAmount(plan),
  finalPriceSnapshot: getPlanTotalPrice(plan),
});

const getVisibility = (plan, index) => {
  if (plan?.visibility) return plan.visibility;
  if (/premium/i.test(plan?.planName || "")) return "Highest";
  if (index === 2) return "Higher";
  if (index === 1) return "Better";
  return "Standard";
};

const hasVideo = (plan) => Boolean(plan?.maxVideos || plan?.hasVehicleVideo);
const hasFeatured = (plan) =>
  Boolean(
    plan?.hasFeaturedListing ||
      plan?.promotionType === "FEATURED_LISTING" ||
      /premium/i.test(plan?.planName || "")
  );
const hasRefresh = (plan) => Boolean(plan?.hasAutomaticListingRefresh || /premium/i.test(plan?.planName || ""));
const hasEnquiries = (plan) => plan?.hasWhatsappPhoneEnquiries !== false;
const needsApproval = (plan) => plan?.requiresAdminApproval !== false;
const isCreateListingPromotionAddOn = (plan) =>
  ["FEATURED_LISTING", "BUMP_TO_TOP", "HOMEPAGE_FEATURED"].includes(plan?.promotionType) ||
  /featured|homepage|bump/i.test(plan?.planName || "");
const FREE_PLAN_UNAVAILABLE_LABEL = "Unavailable";

/* ---------- Card design themes (colors + icon per plan) ---------- */
const PLAN_THEMES = {
  free: {
    Icon: Send,
    iconWrap: "bg-blue-50 text-blue-500",
    title: "text-blue-600",
    price: "text-blue-600",
    selectedCard: "border-blue-500 ring-1 ring-blue-500",
    hoverCard: "hover:border-blue-300",
    button: "border border-blue-500 bg-white text-blue-600",
    buttonSelected: "border border-blue-500 bg-blue-500 text-white",
  },
  basic: {
    Icon: Tag,
    iconWrap: "bg-slate-100 text-slate-500",
    title: "text-slate-700",
    price: "text-slate-600",
    selectedCard: "border-slate-600 ring-1 ring-slate-600",
    hoverCard: "hover:border-slate-300",
    button: "bg-slate-600 text-white",
    buttonSelected: "bg-slate-600 text-white",
  },
  featured: {
    Icon: Star,
    iconWrap: "bg-blue-50 text-[#2454ef]",
    title: "text-[#2454ef]",
    price: "text-[#2454ef]",
    selectedCard: "border-[#2454ef] ring-1 ring-[#2454ef]",
    hoverCard: "hover:border-blue-300",
    button: "bg-[#2454ef] text-white",
    buttonSelected: "bg-[#2454ef] text-white",
  },
  premium: {
    Icon: Crown,
    iconWrap: "bg-orange-50 text-[#f59e0b]",
    title: "text-[#f59e0b]",
    price: "text-[#f59e0b]",
    selectedCard: "border-[#f59e0b] ring-1 ring-[#f59e0b]",
    hoverCard: "hover:border-orange-300",
    button: "bg-[#f59e0b] text-white",
    buttonSelected: "bg-[#f59e0b] text-white",
  },
};

const getPlanTheme = ({ plan, price, isPremium, isMostPopular }) => {
  const name = String(plan?.planName || "").toLowerCase();
  if (/free/.test(name)) return PLAN_THEMES.free;
  if (/basic/.test(name)) return PLAN_THEMES.basic;
  if (/premium/.test(name)) return PLAN_THEMES.premium;
  if (/featured/.test(name)) return PLAN_THEMES.featured;
  if (isPremium) return PLAN_THEMES.premium;
  if (isMostPopular) return PLAN_THEMES.featured;
  if (price <= 0 && !plan?.isComingSoon && plan?.isSelectable !== false) return PLAN_THEMES.free;
  return PLAN_THEMES.basic;
};

const FeatureLine = ({ icon: Icon, children }) => (
  <li className={`flex items-center gap-2 ${planBodyTextClass}`}>
    <Icon size={13} strokeWidth={1.8} className="shrink-0 text-slate-500" />
    <span>{children}</span>
  </li>
);

const PlanCard = ({
  plan,
  index,
  selected,
  onSelect,
  isMostPopular,
  isPremium,
  ownedSubscription,
  disabled = false,
  disabledReason = "",
  isSpecialNumber = false,
}) => {
  const price = getPlanBasePrice(plan);
  const isComingSoon = plan?.isComingSoon || plan?.isSelectable === false;
  const isOwned = Boolean(ownedSubscription);
  const theme = getPlanTheme({ plan, price, isPremium, isMostPopular });
  const ThemeIcon = theme.Icon;

  const cardStateClass = disabled
    ? isComingSoon
      ? "cursor-not-allowed border-amber-200 bg-amber-50 text-slate-700 shadow-sm"
      : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-70"
    : selected
      ? `bg-white shadow-sm ${theme.selectedCard}`
      : `border-[#e4eaf2] bg-white ${theme.hoverCard} hover:shadow-sm`;

  const buttonClass = selected
    ? theme.buttonSelected
    : disabled
      ? isComingSoon
        ? "border border-amber-200 bg-white text-amber-700"
        : "bg-slate-100 text-slate-400"
      : theme.button;

  return (
    <button
      type="button"
      onClick={() => onSelect(plan._id)}
      disabled={disabled}
      aria-disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={`relative flex min-h-[245px] flex-col items-stretch rounded-xl border p-3 text-center transition ${cardStateClass}`}
    >
      {isMostPopular ? (
        <span className={`absolute -top-2.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md bg-[#2454ef] px-2.5 py-0.5 text-white shadow-sm ${planChipTextClass}`}>
          <Star size={9} />
          Most Popular
        </span>
      ) : null}

      {isPremium ? (
        <span className={`absolute -top-2.5 right-5 inline-flex items-center gap-1 rounded-full bg-[#f59e0b] px-3 py-0.5 text-white shadow-sm ${planChipTextClass}`}>
          <Star size={10} fill="currentColor" />
          Premium
        </span>
      ) : null}

      {isOwned ? (
        <span className={`absolute right-3 top-3 rounded-full bg-blue-100 px-2 py-0.5 text-blue-700 ${planChipTextClass}`}>
          Purchased
        </span>
      ) : null}

      <span className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${theme.iconWrap}`}>
        <ThemeIcon size={18} fill={theme.Icon === Star ? "currentColor" : "none"} />
      </span>

      <p className={`mt-2 truncate text-[16px] font-extrabold uppercase leading-6 tracking-wide ${theme.title}`}>
        {plan.planName}
      </p>
      <p className={`mt-0.5 flex items-center justify-center gap-1.5 ${planLabelTextClass}`}>
        <Clock3 size={13} />
        {getDurationDays(plan)}
      </p>

      {isComingSoon ? (
        <div className="mt-3 flex justify-center">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-amber-700">
            <LockKeyhole size={12} />
            Coming Soon
          </span>
        </div>
      ) : (
        <p className={`mt-1.5 text-[16px] font-extrabold leading-6 ${theme.price}`}>
          {formatPrice(price, plan.currency)}
        </p>
      )}
      {!isComingSoon ? (
        <p className={`mt-0.5 ${planLabelTextClass}`}>
          {getVatLabel(plan)}
        </p>
      ) : null}
      {isComingSoon ? (
        <p className="mt-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold leading-5 text-amber-800">
          This paid plan is not active in {plan.countryName || "your country"} yet.
        </p>
      ) : null}

      <div className="my-2 h-px w-full bg-[#e4eaf2]" />

      <div className="flex-1 text-left">
        <ul className="space-y-1.5">
          <FeatureLine icon={CalendarDays}>{getDurationDays(plan)} Listing</FeatureLine>
          {plan.maxPhotos ? <FeatureLine icon={ImageIcon}>Up to {plan.maxPhotos} Photos</FeatureLine> : null}
          {hasVideo(plan) ? (
            <FeatureLine icon={Video}>
              {plan.maxVideos || 1} {isSpecialNumber ? "Video" : "Vehicle Video"}
            </FeatureLine>
          ) : null}
          <FeatureLine icon={SignalHigh}>{getVisibility(plan, index)} Visibility</FeatureLine>
        </ul>
        {hasEnquiries(plan) ? (
          <>
            <div className="my-2 h-px w-full bg-[#e4eaf2]" />
            <ul>
              <FeatureLine icon={MessageCircle}>WhatsApp &amp; Phone Enquiries</FeatureLine>
            </ul>
          </>
        ) : null}
      </div>

      <span
        className={`mt-3 flex h-9 items-center justify-center rounded-lg text-[13px] font-medium ${buttonClass}`}
      >
        {selected
          ? isOwned
            ? "✓ Using Existing Plan"
            : "✓ Selected"
          : disabled
            ? isComingSoon
              ? "Coming Soon"
              : ""
          : isOwned
            ? "Use Plan"
            : price <= 0
              ? "Start Free"
              : `Choose ${plan.planName}`}
      </span>
      {disabled && disabledReason && !isComingSoon ? (
        <span className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs font-semibold leading-5 text-red-600">
          {disabledReason}
        </span>
      ) : null}
    </button>
  );
};

const CompareValue = ({ value }) => {
  if (value === true) return <span className="text-xl font-black text-blue-500">✓</span>;
  if (value === false || value === "" || value === null || value === undefined) {
    return <span className="text-slate-300">—</span>;
  }
  return <span>{value}</span>;
};

const AddOnCard = ({ plan, selected, onToggle }) => {
  const isHomepage = /home|featured/i.test(plan.planName || "");

  return (
    <button
      type="button"
      onClick={() => onToggle(plan._id)}
      className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border bg-white p-4 text-left transition sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-4 ${
        selected
          ? "border-[#2454ef] ring-1 ring-[#2454ef]"
          : "border-[#e4eaf2] hover:border-blue-200"
      }`}
    >
      {/* Icon */}
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
          isHomepage ? "bg-[#fff4e5]" : "bg-[#eaf1ff]"
        }`}
      >
        {isHomepage ? (
          <Star size={18} fill="#e88200" stroke="#e88200" />
        ) : (
          <Rocket size={18} className="text-[#2454ef]" />
        )}
      </span>

      {/* Title + description */}
      <span className="min-w-0 flex-1">
        <span className={`block ${planCardTitleClass}`}>{plan.planName}</span>
        <span className={`mt-1 block ${planBodyTextClass}`}>
          {isHomepage
            ? "Display your listing on the GulfInCart homepage for maximum exposure."
            : "Move your listing back to the top of search results for increased visibility."}
        </span>
        <span className={`mt-0.5 block ${planLabelTextClass}`}>{getVatLabel(plan)}</span>
      </span>

      {/* Price */}
      <span className="col-span-2 flex items-center justify-between gap-4 border-t border-[#edf2f7] pt-3 sm:col-span-1 sm:border-t-0 sm:pt-0">
        <PlanPriceText size="md" tone="accent" className="shrink-0 whitespace-nowrap">
          {formatPrice(getPlanBasePrice(plan), plan.currency)}
        </PlanPriceText>

        {/* Checkbox */}
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
            selected ? "border-[#2454ef] bg-[#2454ef] text-white" : "border-slate-400 bg-white"
          }`}
        >
          {selected ? <Check size={15} strokeWidth={3} /> : null}
        </span>
      </span>
    </button>
  );
};

const Step3Plan = ({ useWizardHook = useListingWizard }) => {
  const {
    listing,
    isSaving,
    saveStep,
    goPrevious,
    saveDraft,
    goToStep,
    updateListingPreview,
    singlePage,
  } = useWizardHook();
  const searchParams = useSearchParams();

  const categoryName = listing?.category?.name || "";
  const subscriptionCategory = mapCatalogCategoryToSubscriptionCategory(categoryName);
  const requestedPlanId = searchParams.get("planId") || "";
  const requestedPlanCategory = searchParams.get("planCategory") || "";

  const [allPlans, setAllPlans] = useState([]);
  const [ownedSubscriptions, setOwnedSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [freeEligibility, setFreeEligibility] = useState({
    eligible: true,
    reason: "",
  });
  const [selectedPlanId, setSelectedPlanId] = useState(
    String(
      listing?.planLimitsSnapshot?.planId ||
        listing?.subscriptionUsed?.plan ||
        requestedPlanId ||
        ""
    )
  );
  const [selectedAddOnPlanIds, setSelectedAddOnPlanIds] = useState(
    (listing?.addOns || []).map((addOn) => String(addOn.planId || "")).filter(Boolean)
  );
  const [showValidation, setShowValidation] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const isPaidPlanLocked = Boolean(listing?.listingPlanPurchase);
  const isSpecialNumber = listing?.category?.vehicleFormType === "SPECIAL_NUMBER";
  const videoFeatureLabel = isSpecialNumber ? "Video" : "Vehicle Video";

  useEffect(() => {
    let isMounted = true;

    const fetchPlans = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        const [plans, subscriptions, eligibility] = await Promise.all([
          getPlansByCategoryApi(subscriptionCategory),
          getUsableSubscriptionsApi(subscriptionCategory).catch(() => []),
          getFreeListingEligibilityApi(subscriptionCategory).catch(() => ({ eligible: true, reason: "" })),
        ]);
        if (!isMounted) return;
        setAllPlans(plans || []);
        setOwnedSubscriptions((subscriptions || []).filter((subscription) => !subscription.isAddOn));
        setFreeEligibility(eligibility || { eligible: true, reason: "" });
        setSelectedPlanId((current) => {
          const activeCorePlans = (plans || []).filter(
            (plan) => !plan.isAddOn && plan.status === "ACTIVE"
          );
          const selectableCorePlans = activeCorePlans.filter(
            (plan) =>
              plan.isSelectable !== false &&
              (getPlanTotalPrice(plan) > 0 || eligibility?.eligible !== false)
          );
          const listingSelectedPlanId = String(
            listing?.planLimitsSnapshot?.planId || listing?.subscriptionUsed?.plan || ""
          );
          const requestedPlanBelongsHere = activeCorePlans.some(
            (plan) =>
              String(plan._id) === String(requestedPlanId) &&
              (!requestedPlanCategory || plan.category === requestedPlanCategory)
          );

          if (listingSelectedPlanId) return listingSelectedPlanId;
          if (requestedPlanBelongsHere) return String(requestedPlanId);
          if (current && selectableCorePlans.some((plan) => String(plan._id) === String(current))) {
            return current;
          }

          const firstCorePlan = selectableCorePlans
            .sort((a, b) => getPlanOrder(a) - getPlanOrder(b))[0];

          return firstCorePlan?._id ? String(firstCorePlan._id) : "";
        });
      } catch (error) {
        if (!isMounted) return;
        setLoadError(error.response?.data?.message || error.message || "Unable to load plans");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPlans();

    return () => {
      isMounted = false;
    };
  }, [listing?.planLimitsSnapshot?.planId, listing?.subscriptionUsed?.plan, requestedPlanCategory, requestedPlanId, subscriptionCategory]);

  const corePlans = useMemo(
    () =>
      allPlans
        .filter((plan) => !plan.isAddOn && plan.status === "ACTIVE")
        .sort((a, b) => getPlanOrder(a) - getPlanOrder(b)),
    [allPlans]
  );

  const addOnPlans = useMemo(
    () =>
      allPlans
        .filter((plan) => plan.isAddOn && plan.status === "ACTIVE")
        .filter((plan) => plan.isSelectable !== false)
        .filter(isCreateListingPromotionAddOn),
    [allPlans]
  );

  const mostPopularId =
    corePlans.find((plan) => plan.isMostPopular)?._id ||
    corePlans[Math.min(2, corePlans.length - 1)]?._id;
  const premiumPlanId = corePlans.at(-1)?._id;

  const findOwnedSubscription = (planId) =>
    ownedSubscriptions.find(
      (subscription) => String(subscription.plan?._id || subscription.plan) === String(planId)
    );

  useEffect(() => {
    if (!updateListingPreview || isPaidPlanLocked || !corePlans.length) return;

    const selectedPlan = corePlans.find((plan) => String(plan._id) === String(selectedPlanId));
    const selectedAddOns = selectedAddOnPlanIds
      .map((planId) => addOnPlans.find((plan) => String(plan._id) === String(planId)))
      .filter(Boolean)
      .map(buildAddOnPreview);

    updateListingPreview({
      ...(selectedPlan ? { planLimitsSnapshot: buildPlanPreview(selectedPlan) } : {}),
      addOns: selectedAddOns,
    });
  }, [
    addOnPlans,
    corePlans,
    isPaidPlanLocked,
    selectedAddOnPlanIds,
    selectedPlanId,
    updateListingPreview,
  ]);

  const toggleAddOn = (planId) => {
    setSelectedAddOnPlanIds((current) =>
      current.includes(String(planId)) ? [] : [String(planId)]
    );
  };

  const handleNext = async () => {
    if (isPaidPlanLocked) {
      if (singlePage) await saveStep(3, null);
      else goToStep(10);
      return;
    }

    if (!selectedPlanId) {
      setShowValidation(true);
      return;
    }

    const ownedSubscription = findOwnedSubscription(selectedPlanId);
    const selectedPlan = corePlans.find((plan) => String(plan._id) === String(selectedPlanId));

    if (!selectedPlan?.isSelectable) {
      setShowValidation(true);
      return;
    }

    if (selectedPlan && getPlanTotalPrice(selectedPlan) <= 0 && freeEligibility.eligible === false) {
      setShowValidation(true);
      return;
    }

    await saveStep(3, ownedSubscription
      ? {
          subscriptionId: String(ownedSubscription._id),
          addOnPlanIds: selectedAddOnPlanIds,
        }
      : {
          planId: selectedPlanId,
          addOnPlanIds: selectedAddOnPlanIds,
        });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {loadError}
      </div>
    );
  }

  return (
    <div>
      <div>
        <PlanSectionHeading>Choose Your Listing Plan</PlanSectionHeading>
        <PlanSectionDescription>
          Select the package that best fits your listing and reach more potential buyers.
        </PlanSectionDescription>
      </div>

      <div
        className={`mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4 ${
          showValidation ? "rounded-2xl ring-2 ring-red-400 ring-offset-2" : ""
        }`}
      >
        {corePlans.map((plan, index) => (
          <PlanCard
            key={plan._id}
            plan={plan}
            index={index}
            selected={selectedPlanId === String(plan._id)}
            onSelect={(planId) => {
              if (isPaidPlanLocked) return;
              if (plan.isSelectable === false) {
                setShowValidation(true);
                return;
              }
              if (getPlanTotalPrice(plan) <= 0 && freeEligibility.eligible === false) {
                setShowValidation(true);
                return;
              }
              setSelectedPlanId(String(planId));
              setShowValidation(false);
            }}
            isMostPopular={String(plan._id) === String(mostPopularId)}
            isPremium={String(plan._id) === String(premiumPlanId)}
            ownedSubscription={findOwnedSubscription(plan._id)}
            disabled={
              isPaidPlanLocked ||
              plan.isSelectable === false ||
              (getPlanTotalPrice(plan) <= 0 && freeEligibility.eligible === false)
            }
            disabledReason={
              isPaidPlanLocked
                ? "Payment is already completed for this listing."
                : plan.isSelectable === false
                  ? `${plan.planName} is coming soon in ${plan.countryName || "your country"}.`
                  : FREE_PLAN_UNAVAILABLE_LABEL
            }
            isSpecialNumber={isSpecialNumber}
          />
        ))}
      </div>

      {isPaidPlanLocked ? (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          Payment is already completed for this listing. Continue to review to submit it.
        </div>
      ) : null}

      {showValidation ? (
        <p className="mt-2 text-xs font-medium text-red-600">
          {freeEligibility.eligible === false
            ? FREE_PLAN_UNAVAILABLE_LABEL
            : "Please select a plan to continue"}
        </p>
      ) : null}

      {corePlans.length ? (
        <div className="mt-6 overflow-hidden rounded-xl border border-[#e4eaf2] bg-white">
          <button
            type="button"
            onClick={() => setIsCompareOpen((value) => !value)}
            className="flex w-full items-center gap-2 px-5 py-4 text-left text-[15px] font-semibold leading-5 text-slate-900"
          >
            Compare Plans
            <ChevronDown size={18} className={`transition ${isCompareOpen ? "rotate-180" : ""}`} />
          </button>

          {isCompareOpen ? (
            <div className="overflow-x-auto border-t border-[#edf2f7]">
              <table className="w-full min-w-[780px] text-sm">
                <thead className="bg-[#f8fafc] text-slate-500">
                  <tr>
                    <th className="w-56 px-5 py-4 text-left text-[15px] font-semibold leading-5 text-slate-900">Feature</th>
                    {corePlans.map((plan) => (
                      <th key={plan._id} className="px-5 py-4 text-center text-[15px] font-semibold leading-5 text-slate-900">
                        {plan.planName}
                        {plan._id === mostPopularId ? <span className="text-amber-400">☆</span> : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f7] text-slate-700">
                  {[
                    ["Listing Duration", (plan) => getDurationDays(plan)],
                    ["Maximum Photos", (plan) => (plan.maxPhotos ? `${plan.maxPhotos} Photos` : "—")],
                    [videoFeatureLabel, (plan) => hasVideo(plan)],
                    ["Visibility", (plan, index) => getVisibility(plan, index)],
                    ["Automatic Listing Refresh", (plan) => hasRefresh(plan)],
                    ["WhatsApp & Phone Enquiries", (plan) => hasEnquiries(plan)],
                    ["Admin Approval", (plan) => needsApproval(plan)],
                  ].map(([label, getValue]) => (
                    <tr key={label} className="odd:bg-white even:bg-[#fbfdff]">
                      <td className="px-5 py-4 text-[15px] font-semibold leading-5 text-slate-900">{label}</td>
                      {corePlans.map((plan, index) => (
                        <td key={plan._id} className="px-5 py-4 text-center text-[13px] font-normal leading-5 text-slate-500">
                          <CompareValue value={getValue(plan, index)} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      {addOnPlans.length ? (
        <div className="mt-8">
          <h3 className={planCardTitleClass}>Add-ons</h3>
          <div className="mt-3 grid gap-4 xl:grid-cols-2">
            {addOnPlans.map((plan) => (
              <AddOnCard
                key={plan._id}
                plan={plan}
                selected={selectedAddOnPlanIds.includes(String(plan._id))}
                onToggle={toggleAddOn}
              />
            ))}
          </div>
        </div>
      ) : null}

      <WizardFooterNav
        onPrevious={goPrevious}
        onSaveDraft={saveDraft}
        onNext={handleNext}
        isSaving={isSaving}
      />
    </div>
  );
};

export default Step3Plan;
