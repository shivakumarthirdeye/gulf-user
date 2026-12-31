import {
  CalendarDays,
  Check,
  Crown,
  LayoutGrid,
  ListChecks,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import PlanPriceText from "./PlanPriceText";
import {
  planBodyTextClass,
  planCardTitleClass,
  planChipTextClass,
  planLabelTextClass,
} from "./PlanTypography";

const BULK_THEMES = [
  {
    key: "starter",
    Icon: ListChecks,
    iconWrap: "bg-slate-100 text-slate-800",
    title: "text-slate-800",
    price: "text-slate-800",
    badge: "bg-slate-100 text-slate-800",
    selectedCard: "border-slate-700 ring-1 ring-slate-700",
    hoverCard: "hover:border-slate-400",
    button: "border border-slate-700 bg-white text-slate-800 hover:bg-slate-50",
    buttonSelected: "border border-slate-800 bg-slate-800 text-white",
    check: "text-slate-700",
  },
  {
    key: "growth",
    Icon: LayoutGrid,
    iconWrap: "bg-blue-50 text-[#2454ef]",
    title: "text-[#2454ef]",
    price: "text-[#2454ef]",
    badge: "bg-blue-50 text-[#2454ef]",
    selectedCard: "border-[#2454ef] ring-1 ring-[#2454ef]",
    hoverCard: "hover:border-blue-300",
    button: "border border-[#2454ef] bg-white text-[#2454ef] hover:bg-blue-50",
    buttonSelected: "border border-[#2454ef] bg-[#2454ef] text-white",
    check: "text-[#2454ef]",
  },
  {
    key: "scale",
    Icon: Rocket,
    iconWrap: "bg-violet-50 text-violet-600",
    title: "text-violet-700",
    price: "text-violet-700",
    badge: "bg-violet-50 text-violet-700",
    selectedCard: "border-violet-500 ring-1 ring-violet-500",
    hoverCard: "hover:border-violet-300",
    button: "border border-violet-500 bg-white text-violet-700 hover:bg-violet-50",
    buttonSelected: "border border-violet-600 bg-violet-600 text-white",
    check: "text-violet-600",
  },
  {
    key: "premium",
    Icon: Crown,
    iconWrap: "bg-orange-50 text-[#f59e0b]",
    title: "text-[#d97706]",
    price: "text-[#d97706]",
    badge: "bg-orange-50 text-[#d97706]",
    selectedCard: "border-[#f59e0b] ring-1 ring-[#f59e0b]",
    hoverCard: "hover:border-orange-300",
    button: "border border-[#f59e0b] bg-white text-[#d97706] hover:bg-orange-50",
    buttonSelected: "border border-[#f59e0b] bg-[#f59e0b] text-white",
    check: "text-[#f59e0b]",
  },
];

const formatPrice = (value, currency = "BHD") => {
  if (value === null || value === undefined) return "Coming Soon";
  return `${currency} ${Number(value || 0).toFixed(3)}`;
};

const getPlanBasePrice = (plan) =>
  Number(plan?.basePrice ?? plan?.pricingTiers?.[0]?.basePrice ?? plan?.pricingTiers?.[0]?.price ?? 0);

const getVatLabel = (plan) => {
  const taxName = plan?.taxName || plan?.pricingTiers?.[0]?.taxName || "VAT";
  return plan?.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`;
};

const getBulkTheme = ({ plan, index = 0, isPremium, isPopular }) => {
  const name = String(plan?.planName || "").toLowerCase();
  const price = getPlanBasePrice(plan);

  if (isPremium || /premium|ultimate|max|elite/.test(name)) return BULK_THEMES[3];
  if (/business|pro|plus|advanced|scale/.test(name)) return BULK_THEMES[2];
  if (isPopular || /growth|standard|featured/.test(name)) return BULK_THEMES[1];
  if (/free/.test(name) || price <= 0) return BULK_THEMES[0];
  if (/basic|starter|lite|start/.test(name)) return BULK_THEMES[0];

  return BULK_THEMES[index % BULK_THEMES.length];
};

const getFeatureLines = (plan) =>
  [
    plan.activeListingCount ? `Up to ${plan.activeListingCount} Active Listings` : "",
    plan.maxPhotos ? `Up to ${plan.maxPhotos} Photos per Vehicle` : "",
    plan.maxVideos ? `${plan.maxVideos} Video${Number(plan.maxVideos) > 1 ? "s" : ""} per Listing` : "",
    plan.listingDuration ? `${plan.listingDuration} validity` : "",
  ].filter(Boolean);

const getPlanDescription = ({ plan, isPremium, isPopular }) =>
  plan.description ||
  (isPremium
    ? "Built for high-volume inventory teams that need maximum listing capacity."
    : isPopular
      ? "Balanced capacity and visibility for growing dealer inventory."
      : "A clean starting point for managing multiple vehicles in one workflow.");

const BulkListingPlanCard = ({
  plan,
  index = 0,
  isSelected = false,
  isPremium = false,
  isPopular = false,
  isPurchasing = false,
  isActive = false,
  onSelect,
  actionLabel,
}) => {
  const price = getPlanBasePrice(plan);
  const isComingSoon = plan?.isComingSoon || plan?.isSelectable === false;
  const theme = getBulkTheme({ plan, index, isPremium, isPopular });
  const ThemeIcon = theme.Icon;
  const featureLines = getFeatureLines(plan);
  const disabled = isPurchasing || isComingSoon;

  return (
    <article
      className={`relative flex min-h-[300px] flex-col rounded-xl border bg-white p-3 text-center transition ${
        isSelected
          ? `shadow-sm ${theme.selectedCard}`
          : `border-[#e4eaf2] ${theme.hoverCard} hover:shadow-sm`
      }`}
    >
      {isPopular ? (
        <span className={`absolute -top-2.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md bg-[#2454ef] px-2.5 py-0.5 text-white shadow-sm ${planChipTextClass}`}>
          <Sparkles size={10} fill="currentColor" />
          Most Popular
        </span>
      ) : null}

      {isPremium ? (
        <span className={`absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-[#f59e0b] px-3 py-0.5 text-white shadow-sm ${planChipTextClass}`}>
          <Crown size={10} fill="currentColor" />
          Premium
        </span>
      ) : null}

      {isActive ? (
        <span className={`absolute right-3 top-3 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700 ${planChipTextClass}`}>
          Active
        </span>
      ) : null}

      <span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${theme.iconWrap}`}>
        <ThemeIcon size={19} fill={ThemeIcon === Crown ? "currentColor" : "none"} />
      </span>

      <p className={`mt-2 break-words text-[16px] font-extrabold uppercase leading-6 tracking-wide ${theme.title}`}>
        {plan.planName}
      </p>
      <p className={`mt-0.5 flex items-center justify-center gap-1.5 ${planLabelTextClass}`}>
        <CalendarDays size={13} />
        {plan.listingDuration || "30 Days"}
      </p>

      <PlanPriceText size="md" tone="accent" className={`mt-2 ${theme.price}`}>
        {isComingSoon ? "Coming Soon" : formatPrice(price, plan.currency)}
      </PlanPriceText>
      {!isComingSoon ? (
        <p className={`mt-0.5 ${planLabelTextClass}`}>{getVatLabel(plan)}</p>
      ) : null}

      <p className={`mt-3 min-h-[44px] ${planBodyTextClass}`}>
        {getPlanDescription({ plan, isPremium, isPopular })}
      </p>

      <div className="my-3 h-px w-full bg-[#e4eaf2]" />

      <ul className="flex-1 space-y-1.5 text-left">
        {featureLines.map((feature) => (
          <li key={feature} className={`flex items-center gap-2 ${planBodyTextClass}`}>
            <Check size={13} strokeWidth={2.4} className={`shrink-0 ${theme.check}`} />
            <span>{feature}</span>
          </li>
        ))}
        <li className={`flex items-center gap-2 ${planBodyTextClass}`}>
          <ShieldCheck size={13} strokeWidth={2} className={`shrink-0 ${theme.check}`} />
          <span>Bulk workflow and session management</span>
        </li>
      </ul>

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && onSelect?.(plan)}
        className={`mt-3 flex h-10 w-full items-center justify-center rounded-lg text-[13px] font-medium transition disabled:cursor-wait disabled:opacity-70 ${
          isSelected ? theme.buttonSelected : theme.button
        }`}
      >
        {isPurchasing ? (
          "Processing..."
        ) : isComingSoon ? (
          "Coming Soon"
        ) : isSelected ? (
          <span className="flex items-center gap-2">
            <Check size={16} strokeWidth={3} />
            {actionLabel || "Selected"}
          </span>
        ) : (
          actionLabel || (isPremium ? "Choose Premium" : "Choose Plan")
        )}
      </button>
    </article>
  );
};

export default BulkListingPlanCard;
