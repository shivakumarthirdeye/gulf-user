"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Star,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { dealerApi } from "../../api/dealerApi";
import BusinessShowcasePlans from "../../../subscription/components/BusinessShowcasePlans";
import PlanPriceText from "../../../subscription/components/PlanPriceText";
import {
  PlanSectionDescription,
  PlanSectionHeading,
  planBodyTextClass,
  planCardTitleClass,
} from "../../../subscription/components/PlanTypography";
import { getDealerPlanFeatures } from "../../utils/dealerPlanFeatures";

const getPlanBasePrice = (plan) =>
  Number(plan?.basePrice ?? plan?.pricingTiers?.[0]?.basePrice ?? plan?.pricingTiers?.[0]?.price ?? 0);

const getPlanTotalPrice = (plan) =>
  Number(plan?.finalPrice ?? plan?.pricingTiers?.[0]?.finalPrice ?? getPlanBasePrice(plan));

const getPlanTaxAmount = (plan) =>
  Number(plan?.vatAmount ?? plan?.pricingTiers?.[0]?.vatAmount ?? 0);

const getTaxLabel = (plan) => {
  const taxName = plan?.taxName || plan?.pricingTiers?.[0]?.taxName || "VAT";
  return plan?.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`;
};

const getPlanLaunchOffer = (plan) => ({
  launchOfferEnabled: Boolean(plan?.launchOfferEnabled),
  launchOfferLabel: plan?.launchOfferLabel || "Launch Offer",
  launchOfferFreeMonths: Number(plan?.launchOfferFreeMonths || 0),
  launchOfferFirstPurchaseOnly: plan?.launchOfferFirstPurchaseOnly !== false,
});

const formatMoney = (value, currency = "BHD") => {
  if (value === null || value === undefined) return "Coming Soon";
  return `${currency} ${Number(value || 0).toFixed(3)}`;
};


export default function PlanStep({
  draft,
  updateDraft,
  persist,
  errors,
  isPlanLocked = false,
}) {
  const searchParams = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const [planData, addOnData] = await Promise.all([
          dealerApi.getPlans(),
          dealerApi.getAddonPlans(),
        ]);

        if (mounted) {
          setPlans(
            Array.isArray(planData)
              ? planData.filter((plan) => plan?.isAddOn !== true)
              : []
          );
          setAddOns(
            Array.isArray(addOnData)
              ? addOnData.filter(
                  (plan) =>
                    plan?.isAddOn === true &&
                    plan?.promotionType === "FEATURED_DEALER"
                )
              : []
          );
        }
      } catch (err) {
        console.error("Failed to load plans:", err);

        if (mounted) {
          setLoadError("Unable to load plans. Please try again.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectPlan = async (plan) => {
    if (isPlanLocked) return;
    if (plan?.isSelectable === false) {
      return;
    }

    const tier = plan.pricingTiers?.[0];
    const basePrice = getPlanBasePrice(plan);
    const totalPrice = getPlanTotalPrice(plan);

    if (!tier) {
      console.error("Plan has no pricing tier");
      return;
    }

    const launchOffer = getPlanLaunchOffer(plan);

    const patch = {
      plan: {
        id: plan._id,
        planId: plan._id,
        name: plan.planName,
        price: basePrice,
        taxAmount: getPlanTaxAmount(plan),
        total: totalPrice,
        vatPercentage: plan.vatPercentage ?? tier.vatPercentage ?? 0,
        taxName: plan.taxName || tier.taxName || "VAT",
        currency: plan.currency,
        vatLabel: getTaxLabel(plan),
        billing: "Monthly",
        durationDays: tier.durationDays,
        themeColor: plan.themeColor || "",
        businessFeatures: getDealerPlanFeatures(plan),
        ...launchOffer,
      },
      selectedPlan: {
        plan: plan._id,
        planNameSnapshot: plan.planName,
        durationDays: tier.durationDays,
        amount: totalPrice,
        currency: plan.currency,
        themeColor: plan.themeColor || "",
        businessFeatures: getDealerPlanFeatures(plan),
        ...launchOffer,
      },
    };

    if (!patch.plan.businessFeatures.websiteLink || !patch.plan.businessFeatures.socialMediaLinks) {
      patch.business = {};

      if (!patch.plan.businessFeatures.websiteLink) {
        patch.business.website = "";
      }

      if (!patch.plan.businessFeatures.socialMediaLinks) {
        patch.business.instagram = "";
        patch.business.twitter = "";
        patch.business.facebook = "";
      }
    }

    updateDraft(patch);

    if (persist) {
      try {
        await persist(patch);
      } catch (err) {
        console.error("Failed saving selected plan:", err);
      }
    }
  };

  useEffect(() => {
    const planId = searchParams.get("planId");

    if (isPlanLocked || !planId || !plans.length || draft?.selectedPlan?.plan) return;

    const matchedPlan = plans.find((plan) => String(plan._id) === String(planId));

    if (matchedPlan) {
      void handleSelectPlan(matchedPlan);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans, searchParams, draft?.selectedPlan?.plan]);

  // On reopen, the persisted draft brings back `selectedPlan` (the
  // backend-shaped snapshot: plan id, planNameSnapshot, durationDays,
  // amount) but NOT `draft.plan` — that display object (name, price,
  // billing, vatLabel) only ever got set locally inside handleSelectPlan
  // below, so it never survives a reload on its own. OrderSummary and
  // ReviewStep both read from `draft.plan`, which is why they were
  // showing blank/0 even though a plan really was selected and saved.
  //
  // Once the plans list has loaded, if there's a selectedPlan whose id
  // doesn't match what's currently in draft.plan, look up the matching
  // plan and rebuild draft.plan from it — the same shape handleSelectPlan
  // produces, just derived from the saved selection instead of a fresh
  // click.
  useEffect(() => {
    if (!plans.length) return;

    const selectedId = draft?.selectedPlan?.plan;
    if (!selectedId) return;

    if (
      draft?.plan?.id === selectedId &&
      draft?.plan?.businessFeatures
    ) {
      return;
    }

    const matchedPlan = plans.find((p) => p._id === selectedId);
    if (!matchedPlan) return;

    const tier = matchedPlan.pricingTiers?.[0];
    const launchOffer = getPlanLaunchOffer(matchedPlan);

    updateDraft({
      plan: {
        id: matchedPlan._id,
        planId: matchedPlan._id,
        name: matchedPlan.planName,
        price: getPlanBasePrice(matchedPlan),
        taxAmount: getPlanTaxAmount(matchedPlan),
        total: getPlanTotalPrice(matchedPlan),
        vatPercentage: matchedPlan.vatPercentage ?? tier?.vatPercentage ?? 0,
        taxName: matchedPlan.taxName || tier?.taxName || "VAT",
        currency: matchedPlan.currency,
        vatLabel: getTaxLabel(matchedPlan),
        billing: "Monthly",
        durationDays: draft.selectedPlan.durationDays ?? tier?.durationDays,
        themeColor: matchedPlan.themeColor || "",
        businessFeatures: getDealerPlanFeatures(matchedPlan),
        ...launchOffer,
      },
      selectedPlan: {
        themeColor: matchedPlan.themeColor || "",
        businessFeatures: getDealerPlanFeatures(matchedPlan),
        ...launchOffer,
      },
    });
    // Deliberately only re-runs when the plans list or the selected plan
    // id changes — not on every draft update, which would loop since this
    // effect itself calls updateDraft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans, draft?.selectedPlan?.plan]);

  const getAddOnId = (addOn) => addOn.plan || addOn.addOn || addOn.planId || addOn._id || addOn;

  const isAddOnSelected = (addOn) =>
    Array.isArray(draft?.selectedAddOns) &&
    draft.selectedAddOns.some((a) => String(getAddOnId(a)) === String(addOn._id));

  const handleToggleAddOn = async (addOn) => {
    if (isPlanLocked) return;

    const current = Array.isArray(draft?.selectedAddOns)
      ? draft.selectedAddOns
      : [];

    const already = isAddOnSelected(addOn);

    const nextAddOns = already
      ? current.filter((a) => String(getAddOnId(a)) !== String(addOn._id))
      : [
          ...current,
          {
            plan: addOn._id,
            planNameSnapshot: addOn.planName,
            amount: getPlanTotalPrice(addOn),
            baseAmount: getPlanBasePrice(addOn),
            taxAmount: getPlanTaxAmount(addOn),
            vatPercentage: addOn.vatPercentage ?? addOn.pricingTiers?.[0]?.vatPercentage ?? 0,
            taxName: addOn.taxName || addOn.pricingTiers?.[0]?.taxName || "VAT",
            currency: addOn.currency,
            durationDays: addOn.pricingTiers?.[0]?.durationDays || draft?.selectedPlan?.durationDays || 30,
            promotionType: addOn.promotionType,
          },
        ];

    const patch = { selectedAddOns: nextAddOns };

    updateDraft(patch);

    if (persist) {
      try {
        await persist(patch);
      } catch (err) {
        console.error("Failed saving add-on selection:", err);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-slate-500">
        <Loader2 className="animate-spin" size={18} />
        Loading plans...
      </div>
    );
  }

  if (loadError) {
    return <p className="p-4 text-sm text-red-500 sm:p-6">{loadError}</p>;
  }

  const isComingSoonCountry =
    plans.length > 0 && plans.every((plan) => plan.isSelectable === false);

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-5 sm:mb-7">
        <PlanSectionHeading>
          {isPlanLocked
            ? "Your Business Showcase Plan"
            : "Choose Your Business Showcase Plan"}
        </PlanSectionHeading>
        <PlanSectionDescription>
          {isPlanLocked
            ? "Your plan and payment are already completed, so they cannot be changed during resubmission."
            : "Build your business presence. More visibility. More trust. More sales."}
        </PlanSectionDescription>
      </div>

      {isPlanLocked ? (
        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-900">
          <p className="font-bold">Plan locked after payment</p>
          <p className="text-sm text-blue-700">
            You can resubmit your application without paying again. Plan changes are disabled for this review cycle.
          </p>
        </div>
      ) : null}

      {isComingSoonCountry ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
          <h3 className={planCardTitleClass}>
            Dealer Dashboard Coming Soon
          </h3>
          <p className={`mt-2 ${planBodyTextClass}`}>
            Business Showcase plans are not active in {plans[0]?.countryName || "your country"} yet.
          </p>
        </div>
      ) : null}

      <BusinessShowcasePlans
        plans={plans}
        selectedPlanId={draft?.selectedPlan?.plan}
        isSelectionLocked={isPlanLocked}
        onSelectPlan={handleSelectPlan}
        selectOnView
        selectedLabel={isPlanLocked ? "Selected & Paid" : "Selected"}
      />

      {errors?.plan && (
        <p className="mt-3 text-sm text-red-500">{errors.plan}</p>
      )}

      {addOns.length > 0 && (
        <div className="mt-10">
          <h4 className={`mb-4 ${planCardTitleClass}`}>
            Add-ons
          </h4>

          <div className="grid gap-5 md:grid-cols-3">
            {addOns.filter((addOn) => addOn.isSelectable !== false).map((addOn) => {
              const active = isAddOnSelected(addOn);

              return (
                <div
                  key={addOn._id}
                  className={`rounded-2xl border p-5 ${
                    active
                      ? "border-orange-400 bg-orange-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-500">
                    <Star size={18} />
                  </div>

                  <h5 className={planCardTitleClass}>{addOn.planName}</h5>

                  <PlanPriceText size="md" tone="accent" className="mt-1">
                    {formatMoney(getPlanBasePrice(addOn), addOn.currency)}
                  </PlanPriceText>

                  {addOn.description && (
                    <p className={`mt-1 ${planBodyTextClass}`}>
                      {addOn.description}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isPlanLocked}
                    onClick={() => handleToggleAddOn(addOn)}
                    className={`mt-4 w-full rounded-full border py-2.5 text-[13px] font-medium ${
                      isPlanLocked
                        ? "cursor-default border-slate-200 bg-slate-100 text-slate-400"
                        : active
                        ? "border-orange-400 bg-orange-100 text-orange-700"
                        : "border-slate-200 bg-white text-blue-600 hover:bg-slate-50"
                    }`}
                  >
                    {isPlanLocked
                      ? active
                        ? "Added & Paid"
                        : "Locked"
                      : active
                      ? "Added"
                      : "Add Featured Dealer"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
