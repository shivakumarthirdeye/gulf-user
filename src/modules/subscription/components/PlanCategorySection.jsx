"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { getPlansByCategoryApi } from "../api/subscriptionApi";
import { getUsableSubscriptionsApi } from "../api/userSubscriptionApi";
import PlanCard from "./PlanCard";
import AddOnCard from "./AddOnCard";
import BusinessShowcasePlans from "./BusinessShowcasePlans";
import BulkListingPlanCard from "./BulkListingPlanCard";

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

const PlanCategorySection = ({
  category,
  onSelectPlan,
  purchasingPlanId,
  showAddOnsAsInfo = false,
  variant = "default",
}) => {
  const [plans, setPlans] = useState([]);
  const [activePlanIds, setActivePlanIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const refetchActiveSubscriptions = async () => {
    try {
      const usable = await getUsableSubscriptionsApi(category);
      setActivePlanIds(usable.map((subscription) => subscription.plan));
    } catch {
      // Silently ignore — worst case, buttons just show "Choose Plan"
      // instead of "Active", not a blocking failure.
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setLoadError("");

        const [plansData, usableData] = await Promise.all([
          getPlansByCategoryApi(category),
          getUsableSubscriptionsApi(category).catch(() => []),
        ]);

        if (isMounted) {
          setPlans(plansData);
          setActivePlanIds(usableData.map((subscription) => subscription.plan));
        }
      } catch (error) {
        if (isMounted) {
          const message =
            error.response?.data?.message ||
            error.message ||
            "Unable to load plans";

          setLoadError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [category]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 size={26} className="animate-spin text-slate-400" />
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

  const corePlans = plans
    .filter((plan) => !plan.isAddOn)
    .sort((a, b) => getPlanOrder(a) - getPlanOrder(b));

  const addOnPlans = plans.filter((plan) => plan.isAddOn && plan.isSelectable !== false);

  const lastCorePlanId = corePlans.at(-1)?._id;
  const isBulkListingCategory = category === "BULK_LISTING";
  const bulkPopularPlanId =
    corePlans.find((plan) => /business|growth|standard/i.test(plan.planName || ""))?._id ||
    corePlans[Math.min(1, corePlans.length - 1)]?._id;
  const coreGridClass =
    corePlans.length <= 3
      ? "mx-auto grid max-w-[860px] gap-6 sm:grid-cols-2 lg:grid-cols-3"
      : "grid gap-6 sm:grid-cols-2 lg:grid-cols-4";

  if (corePlans.length === 0 && addOnPlans.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
        No plans available for this category yet
      </div>
    );
  }

  if (variant === "businessShowcase") {
    return (
      <BusinessShowcasePlans
        plans={corePlans}
        activePlanIds={activePlanIds}
        purchasingPlanId={purchasingPlanId}
        onSelectPlan={(selectedPlan) => {
          if (selectedPlan?.isSelectable === false) return;
          onSelectPlan(selectedPlan, refetchActiveSubscriptions);
        }}
      />
    );
  }

  return (
    <div>
      {corePlans.length > 0 && (
        <div className={coreGridClass}>
          {corePlans.map((plan, index) =>
            isBulkListingCategory ? (
              <BulkListingPlanCard
                key={plan._id}
                plan={plan}
                index={index}
                isPremium={plan._id === lastCorePlanId}
                isPopular={plan._id === bulkPopularPlanId}
                isSelected={activePlanIds.includes(plan._id)}
                isActive={activePlanIds.includes(plan._id)}
                isPurchasing={purchasingPlanId === plan._id}
                onSelect={(selectedPlan) => {
                  if (selectedPlan?.isSelectable === false) return;
                  onSelectPlan(selectedPlan, refetchActiveSubscriptions);
                }}
                actionLabel={activePlanIds.includes(plan._id) ? "Active" : undefined}
              />
            ) : (
              <PlanCard
                key={plan._id}
                plan={plan}
                isPremium={plan._id === lastCorePlanId}
                onSelect={(selectedPlan) => {
                  if (selectedPlan?.isSelectable === false) return;
                  onSelectPlan(selectedPlan, refetchActiveSubscriptions);
                }}
                isPurchasing={purchasingPlanId === plan._id}
                isActive={activePlanIds.includes(plan._id)}
              />
            )
          )}
        </div>
      )}

      {addOnPlans.length > 0 && (
        <div className="mt-7 grid gap-7 sm:grid-cols-2">
          {addOnPlans.map((plan) => (
            <AddOnCard
              key={plan._id}
              plan={plan}
              onSelect={
                showAddOnsAsInfo
                  ? undefined
                  : (selectedPlan) => onSelectPlan(selectedPlan, refetchActiveSubscriptions)
              }
              isPurchasing={purchasingPlanId === plan._id}
              isActive={activePlanIds.includes(plan._id)}
              displayOnly={showAddOnsAsInfo}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PlanCategorySection;
