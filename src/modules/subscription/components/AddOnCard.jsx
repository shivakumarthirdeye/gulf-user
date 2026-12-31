import { Check, Rocket, Star } from "lucide-react";

import PlanPriceText from "./PlanPriceText";
import {
  planBodyTextClass,
  planCardTitleClass,
  planLabelTextClass,
} from "./PlanTypography";

const formatPrice = (value, currency = "BHD") =>
  `${currency} ${Number(value || 0).toFixed(2)}`;

const getVatLabel = (plan) => {
  const taxName = plan.taxName || plan.pricingTiers?.[0]?.taxName || "VAT";
  return plan.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`;
};

const isHomepageAddOn = (plan) =>
  /home|featured/i.test(`${plan?.planName || ""} ${plan?.promotionType || ""}`);

const AddOnCard = ({ plan, onSelect, isPurchasing, isActive, displayOnly = false }) => {
  const price = plan.basePrice ?? plan.pricingTiers?.[0]?.basePrice ?? plan.pricingTiers?.[0]?.price ?? 0;
  const isComingSoon = plan?.isComingSoon || plan?.isSelectable === false;
  const isHomepage = isHomepageAddOn(plan);
  const description =
    plan.description ||
    plan.shortDescription ||
    (isHomepage
      ? "Display your listing on the GulfInCart homepage for maximum exposure."
      : "Move your listing back to the top of search results for increased visibility.");

  const icon = (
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
  );

  if (displayOnly) {
    return (
      <div className="flex min-h-[118px] w-full items-center gap-4 rounded-xl border border-[#e4eaf2] bg-white p-4 text-left">
        {icon}

        <span className="min-w-0 flex-1">
          <span className={`block ${planCardTitleClass}`}>{plan.planName}</span>
          <span className={`mt-1 block ${planBodyTextClass}`}>{description}</span>
          {!isComingSoon ? (
            <span className={`mt-0.5 block ${planLabelTextClass}`}>{getVatLabel(plan)}</span>
          ) : null}
        </span>

        <PlanPriceText size="md" tone="accent" className="shrink-0 whitespace-nowrap">
          {isComingSoon ? "Coming Soon" : formatPrice(price, plan.currency || "BHD")}
        </PlanPriceText>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => !isActive && !isComingSoon && onSelect?.(plan)}
      disabled={isPurchasing || isActive || isComingSoon}
      className={`flex w-full items-center gap-4 rounded-xl border bg-white p-4 text-left transition disabled:cursor-not-allowed ${
        isActive
          ? "border-[#2454ef] ring-1 ring-[#2454ef]"
          : "border-[#e4eaf2] hover:border-blue-200 disabled:opacity-70"
      }`}
    >
      {icon}

      <span className="min-w-0 flex-1">
        <span className={`block ${planCardTitleClass}`}>{plan.planName}</span>
        <span className={`mt-1 block ${planBodyTextClass}`}>{description}</span>
        {!isComingSoon ? (
          <span className={`mt-0.5 block ${planLabelTextClass}`}>{getVatLabel(plan)}</span>
        ) : null}
      </span>

      <PlanPriceText size="md" tone="accent" className="shrink-0 whitespace-nowrap">
        {isComingSoon ? "Coming Soon" : formatPrice(price, plan.currency || "BHD")}
      </PlanPriceText>

      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
          isActive
            ? "border-[#2454ef] bg-[#2454ef] text-white"
            : "border-slate-400 bg-white text-transparent"
        }`}
      >
        {isActive ? <Check size={15} strokeWidth={3} /> : null}
      </span>
    </button>
  );
};

export default AddOnCard;
