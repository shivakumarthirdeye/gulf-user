"use client";

import {
  BadgePercent,
  Check,
  Grid2X2,
  Loader2,
  Megaphone,
  PackageCheck,
  Tag,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  getAdvertisementPromotionsApi,
  getAdvertisementSubscriptionsApi,
} from "@/modules/advertisement/api/advertisementApi";
import PlanPriceText from "./PlanPriceText";
import {
  PlanSectionDescription,
  PlanSectionHeading,
  planBodyTextClass,
  planCardTitleClass,
} from "./PlanTypography";

const AD_THEMES = {
  HOME_PAGE_BANNER: {
    color: "#2454ef",
    soft: "#eef3ff",
    Icon: Grid2X2,
    title: "Home Page Banner",
    placement: "Main homepage banner",
    description: "Prominent display in the main homepage banner for maximum visibility.",
    size: "1440 x 300 px",
  },
  LISTING_BANNER: {
    color: "#0d6efd",
    soft: "#edf6ff",
    Icon: Megaphone,
    title: "Listing Page Banner",
    placement: "Top of listing page",
    description:
      "Displayed at the top of active listing pages for high-intent buyers.",
    size: "1440 x 250 px",
  },
  SMALL_ADVERTISEMENT_SPACE: {
    color: "#df6b00",
    soft: "#fff5ec",
    Icon: Tag,
    title: "Small Ad Space",
    placement: "Sidebar and other sections",
    description:
      "Compact ad placement across high-traffic areas of the website.",
    size: "300 x 425 px",
  },
};

const CATEGORY_ORDER = [
  "HOME_PAGE_BANNER",
  "LISTING_BANNER",
  "SMALL_ADVERTISEMENT_SPACE",
];

const formatCurrency = (value, currency = "BHD") => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "Coming soon";
  }

  return `${currency} ${Number(value || 0).toFixed(3)}`;
};

const getTierPrice = (plan, durationDays) => {
  const tier = (plan?.pricingTiers || []).find(
    (item) => Number(item.durationDays) === Number(durationDays),
  );

  if (!tier || Number(tier.price) <= 0) return null;
  return Number(tier.price);
};

const getDurationOptions = (plans) => {
  const durations = new Set();

  plans.forEach((plan) => {
    (plan.pricingTiers || []).forEach((tier) => {
      if (Number(tier.durationDays) > 0) {
        durations.add(Number(tier.durationDays));
      }
    });
  });

  return Array.from(durations).sort((a, b) => a - b);
};

const isLaunchOfferLive = (launchOffer) => {
  if (!launchOffer?.enabled) return false;
  if (Number(launchOffer.freeAdditionalDays || 0) <= 0) return false;

  const now = Date.now();
  if (
    launchOffer.validFrom &&
    new Date(launchOffer.validFrom).getTime() > now
  ) {
    return false;
  }
  if (
    launchOffer.validUntil &&
    new Date(launchOffer.validUntil).getTime() < now
  ) {
    return false;
  }

  return true;
};

const getPlanTheme = (plan) => ({
  ...(AD_THEMES[plan?.category] || AD_THEMES.HOME_PAGE_BANNER),
  title:
    plan?.categoryLabel ||
    AD_THEMES[plan?.category]?.title ||
    "Advertisement Plan",
});

const PlanPreview = ({ plan }) => {
  const theme = getPlanTheme(plan);
  const { Icon } = theme;

  if (plan.category === "SMALL_ADVERTISEMENT_SPACE") {
    return (
      <div className="grid grid-cols-[1fr_68px] gap-2.5 rounded-lg border border-slate-100 bg-slate-50/60 p-2.5">
        <div className="space-y-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-2">
              <span className="h-8 w-11 rounded bg-slate-200/80" />
              <span className="flex-1 space-y-1.5 pt-1">
                <span className="block h-1.5 w-16 rounded-full bg-slate-200" />
                <span className="block h-1.5 w-11 rounded-full bg-slate-200/70" />
              </span>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="flex h-[50px] items-center justify-center rounded border border-dashed text-center text-[9px] font-medium leading-3"
              style={{
                borderColor: theme.color,
                color: theme.color,
                backgroundColor: theme.soft,
              }}
            >
              Your
              <br />
              Ad Here
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5">
      <div className="mb-2 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-red-300" />
        <span className="h-2 w-2 rounded-full bg-amber-300" />
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
        <span className="ml-2 h-1.5 w-24 rounded-full bg-slate-200/70" />
      </div>
      <div
        className="relative flex h-[62px] items-center overflow-hidden rounded-md px-3.5 text-white"
        style={{
          background: `linear-gradient(100deg, #07115a, ${theme.color})`,
        }}
      >
        <Icon size={26} className="absolute right-3.5 opacity-20" />
        <div>
          <p className="text-[11px] font-medium leading-4">Your banner here</p>
          <p className="mt-0.5 text-[10px] font-normal opacity-75">
            {theme.size}
          </p>
        </div>
      </div>
    </div>
  );
};

const AdvertisementPlanCard = ({ plan }) => {
  const theme = getPlanTheme(plan);
  const { Icon } = theme;
  const startingTier = (plan.pricingTiers || []).find(
    (tier) => Number(tier.price) > 0,
  );
  const startingPrice = startingTier ? Number(startingTier.price) : null;

  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 pb-5 transition-shadow relative hover:shadow-md">
      <div className="mb-3 flex items-start gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: theme.soft, color: theme.color }}
        >
          <Icon size={17} />
        </span>
        <div className="min-w-0 pt-0.5">
          <h3 className={planCardTitleClass}>
            {theme.title}
          </h3>
          <p className="text-xs font-normal text-slate-500">
            {theme.placement}
          </p>
        </div>
      </div>

      <p className={`mb-3 ${planBodyTextClass}`}>
        {theme.description}
      </p>

      <PlanPreview plan={plan} />

      <div className="mt-3 flex items-baseline justify-between border-t absolute bottom-1 border-slate-100 pt-3">
        <span className="text-xs font-medium text-slate-500 mr-1">
          Starting from
        </span>
        <PlanPriceText as="span" size="sm">
          {formatCurrency(startingPrice, plan.currency || "BHD")}
        </PlanPriceText>
      </div>
    </article>
  );
};

const PriceTable = ({ durations, plans }) => (
  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th className="px-4 py-2.5 text-xs font-medium text-slate-500">
              Advertising space
            </th>
            {durations.map((duration) => (
              <th
                key={duration}
                className="px-4 py-2.5 text-center text-xs font-medium text-slate-500"
              >
                {duration} days
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {plans.map((plan) => {
            const theme = getPlanTheme(plan);
            const { Icon } = theme;

            return (
              <tr
                key={plan._id || plan.category}
                className="border-t border-slate-100"
              >
                <td className="px-4 py-2.5 text-[13px] font-medium text-slate-900">
                  <span className="flex items-center gap-2">
                    <Icon size={14} style={{ color: theme.color }} />
                    {theme.title}
                  </span>
                </td>
                {durations.map((duration) => {
                  const price = getTierPrice(plan, duration);
                  const isPopular = (plan.pricingTiers || []).some(
                    (tier) =>
                      Number(tier.durationDays) === Number(duration) &&
                      tier.isMostPopular,
                  );

                  return (
                    <td
                      key={duration}
                      className={`px-4 py-2.5 text-center text-[13px] ${
                        isPopular
                          ? "bg-rose-50 font-semibold text-rose-600"
                          : "font-normal text-slate-700"
                      }`}
                    >
                      <PlanPriceText
                        as="span"
                        size="xs"
                        tone={isPopular ? "accent" : "default"}
                      >
                        {formatCurrency(price, plan.currency || "BHD")}
                      </PlanPriceText>
                      {isPopular ? (
                        <span className="ml-1.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-medium text-rose-600">
                          Popular
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

const BundleCard = ({ bundle, categoryLookup }) => (
  <article
    className={`relative flex h-full flex-col rounded-xl border bg-white p-4 ${
      bundle.isBestValue ? "border-orange-200" : "border-slate-200"
    }`}
  >
    {bundle.isBestValue ? (
      <span className="absolute right-4 top-4 rounded-full bg-orange-50 px-2 py-1 text-[10px] font-medium text-orange-600">
        Best value
      </span>
    ) : null}

    <div className="pr-20">
      <h3 className={planCardTitleClass}>
        {bundle.name}
      </h3>
      <p className={`mt-1 ${planBodyTextClass}`}>
        {bundle.description}
      </p>
    </div>

    <div className="mt-3 flex flex-wrap gap-1.5">
      {(bundle.items || []).map((item) => {
        const theme = AD_THEMES[item.category] || AD_THEMES.HOME_PAGE_BANNER;
        const label = categoryLookup[item.category] || theme.title;

        return (
          <span
            key={`${item.category}-${item.quantity}`}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium"
            style={{ color: theme.color, backgroundColor: theme.soft }}
          >
            <Check size={11} strokeWidth={3} />
            {item.quantity > 1 ? `${item.quantity} ` : ""}
            {label}
          </span>
        );
      })}
    </div>

    <div className="mt-auto flex items-end justify-between gap-3 pt-4">
      <p className="text-xs font-normal text-slate-500">
        {bundle.baseDurationDays || 30}-day bundle
        {Number(bundle.savings || 0) > 0 ? (
          <span className="mt-0.5 block font-medium text-emerald-600">
            Save {formatCurrency(bundle.savings, bundle.currency || "BHD")}
          </span>
        ) : null}
      </p>
      <p className="text-right">
        {Number(bundle.originalPrice || 0) > 0 ? (
          <span className="block text-[11px] font-normal text-slate-400 line-through">
            {formatCurrency(bundle.originalPrice, bundle.currency || "BHD")}
          </span>
        ) : null}
        <PlanPriceText as="span" size="sm">
          {formatCurrency(bundle.bundlePrice, bundle.currency || "BHD")}
        </PlanPriceText>
      </p>
    </div>
  </article>
);

const AdvertisementPlansSection = ({ onStartAdvertising }) => {
  const [plans, setPlans] = useState([]);
  const [promotions, setPromotions] = useState({
    bundles: [],
    launchOffer: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadAdvertisementPlans = async () => {
      try {
        setIsLoading(true);
        setLoadError("");

        const [plansData, promotionsData] = await Promise.all([
          getAdvertisementSubscriptionsApi(),
          getAdvertisementPromotionsApi().catch(() => ({
            bundles: [],
            launchOffer: null,
          })),
        ]);

        if (!isMounted) return;

        setPlans(
          (plansData || []).sort(
            (a, b) =>
              CATEGORY_ORDER.indexOf(a.category) -
              CATEGORY_ORDER.indexOf(b.category),
          ),
        );
        setPromotions(promotionsData || { bundles: [], launchOffer: null });
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load advertisement plans",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAdvertisementPlans();

    return () => {
      isMounted = false;
    };
  }, []);

  const durations = useMemo(() => getDurationOptions(plans), [plans]);
  const activeBundles = useMemo(
    () =>
      (promotions.bundles || []).filter(
        (bundle) => bundle.status === "ACTIVE" && bundle.isValidForSale,
      ),
    [promotions.bundles],
  );
  const launchOffer = isLaunchOfferLive(promotions.launchOffer)
    ? promotions.launchOffer
    : null;
  const launchTriggerDays = launchOffer?.triggerDurationDays || 30;
  const launchFreeDays = Number(launchOffer?.freeAdditionalDays || 0);
  const categoryLookup = useMemo(
    () =>
      plans.reduce((lookup, plan) => {
        lookup[plan.category] = plan.categoryLabel || getPlanTheme(plan).title;
        return lookup;
      }, {}),
    [plans],
  );

  if (isLoading) {
    return (
      <section className="mt-16 rounded-xl border border-slate-200 bg-white px-5 py-14">
        <div className="flex items-center justify-center gap-2.5 text-sm font-normal text-slate-500">
          <Loader2 size={18} className="animate-spin" />
          Loading advertisement plans...
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="mt-16 rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-normal text-red-700">
        {loadError}
      </section>
    );
  }

  if (plans.length === 0) {
    return null;
  }

  return (
    <section className="mt-16 rounded-xl border border-slate-200 bg-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <PlanSectionHeading>
          Advertisement plans
        </PlanSectionHeading>
        <PlanSectionDescription>
          Promote your business across GulfInCart with placements built for
          visibility, buyer intent, and brand recall.
        </PlanSectionDescription>

        {launchOffer ? (
          <div className="mt-6 flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-left sm:gap-4 sm:px-5 sm:py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 sm:h-10 sm:w-10">
              <Zap size={18} fill="currentColor" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold leading-5 text-slate-900 sm:text-[15px]">
                {launchOffer.title ||
                  `Book any ${launchTriggerDays} day Advertisement and Get ${launchFreeDays} Days FREE`}
              </span>
              <span className="mt-0.5 block text-[12px] font-semibold leading-5 text-amber-700 sm:text-[13px]">
                {launchOffer.description ||
                  `${launchTriggerDays} Days + ${launchFreeDays} Days FREE`}
              </span>
            </span>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {plans.map((plan) => (
          <AdvertisementPlanCard key={plan._id || plan.category} plan={plan} />
        ))}
      </div>

      {durations.length > 0 ? (
        <div className="mt-8">
          <PriceTable plans={plans} durations={durations} />
        </div>
      ) : null}

      {activeBundles.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <PackageCheck size={16} />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900">
                Promotion bundles
              </h3>
              <p className="text-xs font-normal text-slate-500">
                Bundle pricing appears only when active and ready for sale.
              </p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {activeBundles.map((bundle) => (
              <BundleCard
                key={bundle._id || bundle.code}
                bundle={bundle}
                categoryLookup={categoryLookup}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-5">
          {[
            "High visibility across key pages",
            "Multiple placement sizes for different goals",
            "Performance-ready campaign setup",
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 text-[13px] font-normal text-slate-700"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#2454ef]">
                <BadgePercent size={14} />
              </span>
              {item}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onStartAdvertising}
          className="h-10 shrink-0 rounded-lg bg-[#2454ef] px-5 text-[13px] font-medium text-white transition hover:bg-[#163ed0]"
        >
          Book your ad now
        </button>
      </div>
    </section>
  );
};

export default AdvertisementPlansSection;