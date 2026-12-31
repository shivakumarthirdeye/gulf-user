import {
  CalendarDays,
  Check,
  Crown,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  ListChecks,
  Megaphone,
  Send,
  Star,
  Tag,
  Video,
} from "lucide-react";

import { planBodyTextClass, planLabelTextClass } from "./PlanTypography";

const formatPrice = (value, currency = "BHD") => {
  if (value === null || value === undefined) return "Coming Soon";
  return `${currency} ${Number(value || 0).toFixed(2)}`;
};

const featureRows = [
  { key: "listingDuration", icon: CalendarDays, label: (value) => `${value}` },
  { key: "maxPhotos", icon: ImageIcon, label: (value) => `Up to ${value} Photos` },
  { key: "maxVideos", icon: Video, label: (value) => `${value} Video${value > 1 ? "s" : ""}` },
  { key: "activeListingCount", icon: ListChecks, label: (value) => `Up to ${value} Active Listings` },
  { key: "homepageBanner", icon: Home, label: (value) => `${value} Home Page Banner${value > 1 ? "s" : ""}` },
  { key: "listingBanner", icon: Megaphone, label: (value) => `${value} Listing Banner${value > 1 ? "s" : ""}` },
  { key: "smallAdsSpace", icon: LayoutGrid, label: (value) => `${value} Small Ads Space` },
];

/* ---------- Card design themes (colors + icon per plan) ---------- */
const PLAN_THEMES = {
  free: {
    Icon: Send,
    iconWrap: "bg-emerald-50 text-emerald-500",
    title: "text-emerald-600",
    price: "text-emerald-600",
    hoverCard: "hover:border-emerald-300",
    button: "border border-emerald-500 bg-white text-emerald-600 hover:bg-emerald-50",
  },
  basic: {
    Icon: Tag,
    iconWrap: "bg-slate-100 text-slate-500",
    title: "text-slate-700",
    price: "text-slate-600",
    hoverCard: "hover:border-slate-300",
    button: "bg-slate-600 text-white hover:bg-slate-700",
  },
  featured: {
    Icon: Star,
    iconWrap: "bg-blue-50 text-[#2454ef]",
    title: "text-[#2454ef]",
    price: "text-[#2454ef]",
    hoverCard: "hover:border-blue-300",
    button: "bg-[#2454ef] text-white hover:bg-[#1d46cc]",
  },
  premium: {
    Icon: Crown,
    iconWrap: "bg-orange-50 text-[#f59e0b]",
    title: "text-[#f59e0b]",
    price: "text-[#f59e0b]",
    hoverCard: "hover:border-orange-300",
    button: "bg-[#f59e0b] text-white hover:bg-[#d98706]",
  },
};

const getPlanTheme = ({ plan, price, isPremium, isComingSoon }) => {
  const name = String(plan?.planName || "").toLowerCase();
  if (isPremium || /premium/.test(name)) return PLAN_THEMES.premium;
  if (/free/.test(name)) return PLAN_THEMES.free;
  if (/basic/.test(name)) return PLAN_THEMES.basic;
  if (/featured/.test(name)) return PLAN_THEMES.featured;
  if (price <= 0 && !isComingSoon) return PLAN_THEMES.free;
  return PLAN_THEMES.featured;
};

const PlanCard = ({ plan, isPremium, onSelect, isPurchasing, isActive }) => {
  const tier = plan.pricingTiers?.[0] || {};
  const price = plan.basePrice ?? tier.basePrice ?? tier.price ?? 0;
  const taxName = plan.taxName || tier.taxName || "VAT";
  const isComingSoon = plan?.isComingSoon || plan?.isSelectable === false;
  const theme = getPlanTheme({ plan, price, isPremium, isComingSoon });
  const ThemeIcon = theme.Icon;

  const structuredFeatures = featureRows
    .filter((row) => plan[row.key] !== null && plan[row.key] !== undefined)
    .filter((row) => !(row.key === "maxVideos" && !Number(plan[row.key])))
    .map((row) => ({
      key: row.key,
      icon: row.icon,
      text: row.label(plan[row.key]),
    }));

  const customFeatures = (plan.features || []).map((text, index) => ({
    key: `custom-${index}`,
    icon: Check,
    text,
  }));

  const features = [...structuredFeatures, ...customFeatures];
  const planLabel = isPremium ? "Premium Plan" : plan.planName;

  return (
    <div
      className={`flex min-h-[260px] flex-col items-stretch rounded-xl border border-[#e4eaf2] bg-white p-3 text-center transition hover:shadow-sm ${theme.hoverCard}`}
    >
      <span
        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${theme.iconWrap}`}
      >
        <ThemeIcon size={18} fill={theme.Icon === Star ? "currentColor" : "none"} />
      </span>

      <p className={`mt-2 text-[16px] font-extrabold uppercase leading-6 tracking-wide ${theme.title}`}>
        {planLabel}
      </p>

      <p className={`mt-1.5 text-[16px] font-extrabold leading-6 ${theme.price}`}>
        {isComingSoon ? "Coming Soon" : formatPrice(price, plan.currency)}
      </p>
      {!isComingSoon ? (
        <p className={`mt-0.5 ${planLabelTextClass}`}>
          {plan.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`}
        </p>
      ) : null}

      <div className="my-2 h-px w-full bg-[#e4eaf2]" />

      <ul className="flex-1 space-y-1.5 text-left">
        {features.map((feature) => {
          const FeatureIcon = feature.icon;
          return (
            <li
              key={feature.key}
              className={`flex items-center gap-2 ${planBodyTextClass}`}
            >
              <FeatureIcon size={13} strokeWidth={1.8} className="shrink-0 text-slate-500" />
              <span>{feature.text}</span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => !isActive && !isComingSoon && onSelect(plan)}
        disabled={isPurchasing || isActive || isComingSoon}
        className={`mt-3 h-9 w-full rounded-lg text-[13px] font-medium transition disabled:cursor-not-allowed ${
          isActive
            ? "bg-emerald-100 text-emerald-700"
            : isComingSoon
            ? "bg-slate-100 text-slate-500"
            : isPurchasing
            ? `${theme.button} opacity-60`
            : theme.button
        }`}
      >
        {isActive
          ? "✓ Active"
          : isComingSoon
          ? "Coming Soon"
          : isPurchasing
          ? "Processing..."
          : isPremium
          ? "Choose Premium"
          : `Choose ${plan.planName.split(" ")[0]}`}
      </button>
      {theme === PLAN_THEMES.free ? (
        <p className={`mt-2 ${planLabelTextClass}`}>
          Available once per account and verified phone number
        </p>
      ) : null}
    </div>
  );
};

export default PlanCard;