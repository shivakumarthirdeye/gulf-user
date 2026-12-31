"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  Loader2,
  Menu,
  Plus,
  X,
} from "lucide-react";

import { getPlansByCategoryApi } from "@/modules/subscription/api/subscriptionApi";
import {
  getUsableSubscriptionsApi,
  verifyTapPaymentApi,
} from "@/modules/subscription/api/userSubscriptionApi";
import CountryComingSoonPanel from "@/modules/subscription/components/CountryComingSoonPanel";
import {
  handleTapReturnInPaymentWindow,
  subscribeTapPaymentReturn,
} from "@/modules/payment/paymentPopup";
import { useToast } from "@/context/ToastContext";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import BulkListingPlanCard from "@/modules/subscription/components/BulkListingPlanCard";
import ProtectedRoute from "@/routes/ProtectedRoute";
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
  return `${currency} ${Number(value || 0).toFixed(3)}`;
};
const getPlanBasePrice = (plan) =>
  Number(plan?.basePrice ?? plan?.pricingTiers?.[0]?.basePrice ?? plan?.pricingTiers?.[0]?.price ?? 0);

const getPlanTotalPrice = (plan) =>
  Number(plan?.finalPrice ?? plan?.pricingTiers?.[0]?.finalPrice ?? getPlanBasePrice(plan));
const getVatLabel = (plan) => {
  const taxName = plan?.taxName || plan?.pricingTiers?.[0]?.taxName || "VAT";
  return plan?.vatEnabled ? `Incl. ${taxName}` : `Excl. ${taxName}`;
};
const isBumpAddOn = (plan) =>
  plan?.promotionType === "BUMP_TO_TOP" || /bump/i.test(plan?.planName || "");

const Comparison = ({ plans, selectedPlanId, premiumPlanId, popularPlanId, onChoose }) => {
  const [open, setOpen] = useState(false);
  const rows = [
    [
      "Price",
      (plan) =>
        plan.isSelectable === false
          ? "Coming Soon"
          : `${formatPrice(getPlanBasePrice(plan), plan.currency)} / 30 Days · ${getVatLabel(plan)}`,
    ],
    ["Active Listings", (plan) => `Up to ${plan.activeListingCount || "-"}`],
    ["Best For", (plan) => plan.description || "Designed for managing vehicle listings."],
    ["Validity", (plan) => plan.listingDuration || "30 Days"],
    ["Photos Per Vehicle", (plan) => `Up to ${plan.maxPhotos || 20} Photos`],
    ["Video", (plan) => `${plan.maxVideos || 1} Video per Listing`],
  ];

  return (
    <section className="mt-6 rounded-[18px] border border-slate-200 bg-white p-5 shadow-sm xl:p-6">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span className="flex items-center gap-4 text-[15px] font-semibold leading-5 text-slate-900">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100">
            <Menu size={22} className="text-slate-600" />
          </span>
          Compare Plans & Complete Features
        </span>
        <span className="flex items-center gap-2 text-[13px] font-normal leading-5 text-slate-500">
          View Full Comparison
          <ChevronDown size={20} className={`transition ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open ? (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-64 px-6 py-7 text-left text-[15px] font-semibold leading-5 text-slate-900">Features</th>
                {plans.map((plan) => {
                  const selected = String(plan._id) === String(selectedPlanId);
                  const premium = String(plan._id) === String(premiumPlanId);
                  return (
                    <th
                      key={plan._id}
                      className={`px-6 py-7 text-center text-[15px] font-semibold leading-5 ${
                        premium
                          ? "bg-slate-800 text-white"
                          : selected
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-900"
                      }`}
                    >
                      {String(plan._id) === String(popularPlanId) ? (
                        <span className={`mb-2 inline-block rounded-full bg-blue-100 px-3 py-1 uppercase text-blue-600 ${planChipTextClass}`}>
                          Most Popular
                        </span>
                      ) : null}
                      <div>{plan.planName}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, getValue]) => (
                <tr key={label} className="border-b border-slate-200 last:border-b-0">
                  <td className="px-6 py-6 text-[15px] font-semibold leading-5 text-slate-900">{label}</td>
                  {plans.map((plan) => {
                    const selected = String(plan._id) === String(selectedPlanId);
                    const premium = String(plan._id) === String(premiumPlanId);
                    return (
                      <td
                        key={plan._id}
                        className={`px-6 py-6 text-center text-[13px] font-normal leading-5 ${
                          premium
                            ? "text-slate-900"
                            : selected
                              ? "bg-blue-50 text-slate-900"
                              : "text-slate-700"
                        }`}
                      >
                        {getValue(plan) === "Included" ? (
                          <span className="inline-flex items-center gap-2 text-[13px] font-medium leading-5 text-emerald-500">
                            <Check size={20} /> Included
                          </span>
                        ) : (
                          getValue(plan)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="px-6 py-7" />
                {plans.map((plan) => {
                  const selected = String(plan._id) === String(selectedPlanId);
                  const premium = String(plan._id) === String(premiumPlanId);
                  return (
                    <td
                      key={plan._id}
                      className={`px-6 py-7 text-center ${selected ? "bg-blue-50" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => onChoose(plan)}
                        className={`h-12 w-full rounded-lg text-[13px] font-medium ${
                          selected
                            ? "bg-blue-600 text-white"
                            : premium
                              ? "bg-slate-800 text-white"
                              : "border border-slate-200 bg-white text-slate-900"
                        }`}
                      >
                        {selected ? "Selected" : premium ? "Choose Premium" : "Choose Plan"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
};

const ChooseBulkPlanContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const closeBulkListing = () => {
    router.push("/profile/my-listings");
  };

  const [allPlans, setAllPlans] = useState([]);
  const [ownedSubscriptions, setOwnedSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const purchasingPlanId = null;
  const [selectedCorePlanId, setSelectedCorePlanId] = useState(
    () => searchParams.get("planId") || ""
  );
  const [selectedAddOnPlanIds, setSelectedAddOnPlanIds] = useState([]);

  const fetchData = async () => {
    try {
      setIsLoading(true);

      const [plans, owned] = await Promise.all([
        getPlansByCategoryApi("BULK_LISTING"),
        getUsableSubscriptionsApi("BULK_LISTING"),
      ]);

      setAllPlans(plans || []);
      setOwnedSubscriptions(owned || []);
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to load bulk listing plans",
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(fetchData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const verifyPayment = async (tapId) => {
      try {
        const payment = await verifyTapPaymentApi(tapId);

        if (payment.status !== "CAPTURED") {
          showToast(payment.failureReason || "Payment was not completed.", "error");
          return;
        }

        showToast("Plan purchased successfully!", "success");

        if (payment.subscriptionId) {
          router.push(`/bulk-listing/all-listings?subscriptionId=${payment.subscriptionId}`);
          return;
        }

        await fetchData();
      } catch (error) {
        showToast(
          error.response?.data?.message || "Unable to verify payment",
          "error"
        );
      }
    };

    const currentUrl = new URL(window.location.href);
    const tapId = currentUrl.searchParams.get("tap_id");

    if (tapId && handleTapReturnInPaymentWindow(tapId)) {
      return undefined;
    }

    const unsubscribe = subscribeTapPaymentReturn(verifyPayment);

    if (tapId) {
      void verifyPayment(tapId).finally(() => {
        router.replace("/bulk-listing/choose-plan");
      });
    }

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, showToast]);

  const corePlans = useMemo(
    () =>
      allPlans
        .filter((plan) => !plan.isAddOn && plan.status === "ACTIVE")
        .sort((a, b) => getPlanBasePrice(a) - getPlanBasePrice(b)),
    [allPlans]
  );
  const addOnPlans = useMemo(
    () =>
      allPlans
        .filter((plan) => plan.isAddOn && plan.status === "ACTIVE")
        .filter((plan) => plan.isSelectable !== false)
        .filter(isBumpAddOn),
    [allPlans]
  );
  const highestPriceId = corePlans.length > 1 ? corePlans[corePlans.length - 1]._id : null;
  const popularPlanId =
    corePlans.find((plan) => /business/i.test(plan.planName || ""))?._id ||
    corePlans[Math.min(2, corePlans.length - 1)]?._id;
  const selectedPlanId =
    selectedCorePlanId ||
    ownedSubscriptions.find((subscription) => !subscription.isAddOn)?.plan?._id ||
    ownedSubscriptions.find((subscription) => !subscription.isAddOn)?.plan ||
    popularPlanId;

  const findOwnedSubscription = (planId) =>
    ownedSubscriptions.find((sub) => String(sub.plan?._id || sub.plan) === String(planId));

  const goToSelectedPlanSession = () => {
    if (!selectedPlanId) {
      showToast("Please choose a bulk listing plan", "error");
      return;
    }

    const owned = findOwnedSubscription(selectedPlanId);
    const selectedPlan = corePlans.find((plan) => String(plan._id) === String(selectedPlanId));

    if (selectedPlan?.isSelectable === false) {
      showToast(`${selectedPlan.planName} is coming soon in ${selectedPlan.countryName || "your country"}`, "error");
      return;
    }

    const params = new URLSearchParams();
    params.set("subscriptionId", String(owned?._id || selectedPlanId));
    selectedAddOnPlanIds.forEach((planId) => params.append("addOnPlanIds", planId));
    router.push(`/bulk-listing/all-listings?${params.toString()}`);
  };

  const toggleAddOnPlan = (planId) => {
    setSelectedAddOnPlanIds((current) =>
      current.includes(String(planId))
        ? current.filter((id) => id !== String(planId))
        : [...current, String(planId)]
    );
  };

  const isBulkComingSoon =
    corePlans.length > 0 && corePlans.every((plan) => plan.isSelectable === false);
  const comingSoonCountryName = corePlans[0]?.countryName || "your country";

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={28} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (isBulkComingSoon) {
    return (
      <CountryComingSoonPanel
        title="Bulk Listing"
        countryName={comingSoonCountryName}
        description="Bulk listing plans are not active for your registered country yet. Individual free listings remain available for now."
        backHref="/profile/my-listings"
        backLabel="Back to My Listings"
      />
    );
  }

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-2 py-2 sm:px-5 sm:py-4">
      <section className="flex h-[calc(100dvh-16px)] w-full max-w-[1180px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:h-auto sm:max-h-[94vh] sm:rounded-[22px]">
      <header className="border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white sm:h-12 sm:w-12">
              <FileBarChart size={24} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-black text-slate-950 sm:text-lg">List Multiple Vehicles</p>
              <p className="truncate text-xs text-slate-500 sm:text-base">Step 1 of 11 - Choose Plan</p>
            </div>
          </div>
          {/* <div className="hidden items-center gap-3 text-sm font-semibold text-slate-700 md:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Dealer Workspace Connected
          </div> */}
          <button
            type="button"
            onClick={closeBulkListing}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 sm:h-12 sm:w-12"
            aria-label="Close bulk listing"
          >
            <X size={22} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-7 xl:px-8 xl:py-6">
        <section>
          <PlanSectionHeading as="h1">
            Bulk Listing Management
          </PlanSectionHeading>
          <PlanSectionDescription>
            Select the package that best fits your dealership inventory and business needs.
          </PlanSectionDescription>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {corePlans.map((plan, index) => {
              const ownedSubscription = findOwnedSubscription(plan._id);
              return (
                <BulkListingPlanCard
                  key={plan._id}
                  plan={plan}
                  index={index}
                  isSelected={String(plan._id) === String(selectedPlanId)}
                  isPremium={String(plan._id) === String(highestPriceId) && getPlanTotalPrice(plan) > 0}
                  isPopular={String(plan._id) === String(popularPlanId)}
                  isPurchasing={purchasingPlanId === plan._id}
                  isActive={Boolean(ownedSubscription)}
                  onSelect={() => setSelectedCorePlanId(String(plan._id))}
                  actionLabel={String(plan._id) === String(selectedPlanId) ? "Selected" : undefined}
                />
              );
            })}
          </div>

          {corePlans.length === 0 ? (
            <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-base font-semibold text-slate-500">
              No bulk listing plans are available right now.
            </div>
          ) : null}
        </section>

        {corePlans.length ? (
          <Comparison
            plans={corePlans}
            selectedPlanId={selectedPlanId}
            premiumPlanId={highestPriceId}
            popularPlanId={popularPlanId}
            onChoose={(plan) => setSelectedCorePlanId(String(plan._id))}
          />
        ) : null}

        {addOnPlans.length ? (
          <section className="mt-6">
            <h2 className={planCardTitleClass}>Add-ons</h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {addOnPlans.map((plan) => {
                const usageLimit = plan.activeListingCount || 2;
                const selected = selectedAddOnPlanIds.includes(String(plan._id));
                return (
                  <article
                    key={plan._id}
                    className="rounded-[18px] border border-slate-200 bg-white px-4 py-5 shadow-sm sm:px-5"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                      <BarChart3 size={28} />
                    </span>
                    <h3 className={`mt-4 ${planCardTitleClass}`}>
                      Bump to Top ({usageLimit} Vehicles)
                    </h3>
                    <PlanPriceText size="sm" className="mt-2">
                      {formatPrice(getPlanBasePrice(plan), plan.currency)}
                      <span className={planLabelTextClass}> / 30 Days</span>
                    </PlanPriceText>
                    <p className={`mt-4 ${planBodyTextClass}`}>
                      Keep any {usageLimit} selected vehicle listings at the top of search results
                      for increased visibility.
                    </p>
                    <button
  type="button"
  disabled={purchasingPlanId === plan._id}
  onClick={() => toggleAddOnPlan(plan._id)}
  className={`group mt-9 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold
    transition-all duration-200 ease-out
    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
    active:scale-[0.98]
    disabled:cursor-wait disabled:opacity-70
    ${
      selected
        ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 hover:border-blue-700"
        : "border-blue-200 bg-blue-50/60 text-blue-700 hover:border-blue-600 hover:bg-blue-600 hover:text-white hover:shadow-md hover:shadow-blue-600/20"
    }`}
>
  {purchasingPlanId === plan._id ? (
    <Loader2 size={18} className="animate-spin" />
  ) : selected ? (
    <>
      <Check size={16} strokeWidth={3} />
      Selected
    </>
  ) : (
    <>
      <Plus
        size={16}
        strokeWidth={2.5}
        className="transition-transform duration-200 group-hover:rotate-90"
      />
      Add to Listing
    </>
  )}
</button>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="flex flex-col gap-3 px-5 py-4 sm:px-8 md:flex-row md:items-center md:justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-12 items-center justify-center gap-3 rounded-lg border border-slate-200 px-6 text-base font-black text-slate-400 transition hover:bg-slate-50 md:h-11 md:px-6 md:text-sm"
          >
            <ChevronRight size={24} className="rotate-180" />
            Previous
          </button>
          <button
            type="button"
            className="flex h-12 items-center justify-center gap-3 rounded-lg border border-slate-200 px-6 text-base font-black text-slate-700 transition hover:bg-slate-50 md:h-11 md:px-6 md:text-sm"
          >
            <ClipboardList size={22} />
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => {
              goToSelectedPlanSession();
            }}
            className="flex h-12 items-center justify-center gap-3 rounded-lg bg-blue-600 px-6 text-base font-black text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 md:h-11 md:px-6 md:text-sm"
          >
            Next
            <ChevronRight size={24} />
          </button>
        </div>
      </footer>
      </section>
    </main>
  );
};

const ChooseBulkPlanPage = () => {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <ChooseBulkPlanContent />
      </Suspense>
    </ProtectedRoute>
  );
};

export default ChooseBulkPlanPage;
