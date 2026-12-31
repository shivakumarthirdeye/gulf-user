"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useToast } from "@/context/ToastContext";
import PageLoader from "@/components/ui/PageLoader";
import VehicleTypeTabs from "@/modules/subscription/components/VehicleTypeTabs";
import PlanCategorySection from "@/modules/subscription/components/PlanCategorySection";
import AdvertisementPlansSection from "@/modules/subscription/components/AdvertisementPlansSection";
import {
  PlanSectionDescription,
  PlanSectionHeading,
} from "@/modules/subscription/components/PlanTypography";

const individualVehicleOptions = [
  { value: "CARS_BIKES", label: "Cars and Motorcycles" },
  { value: "COMMERCIAL_VEHICLES", label: "Commercial Vehicles" },
  { value: "HEAVY_EQUIPMENT", label: "Heavy Equipment" },
];

const businessVehicleOptions = [
  { value: "BUSINESS_PAGE", label: "Cars and commercial vehicles" },
];

const PricingPlansContent = () => {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();

  const [individualType, setIndividualType] = useState(
    individualVehicleOptions[0].value
  );
  const [businessType, setBusinessType] = useState(
    businessVehicleOptions[0].value
  );

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      showToast("Login or signup first to get access to plans", "info");
      router.replace(`/login?redirect=${encodeURIComponent("/pricing-plans")}`);
    }
  }, [isAuthenticated, isLoading, router, showToast]);

  const handleSelectPlan = (plan) => {

    const isIndividualListingPackage =
      !plan?.isAddOn &&
      (plan?.planType === "INDIVIDUAL_LISTING" ||
        individualVehicleOptions.some((option) => option.value === plan?.category));

    if (isIndividualListingPackage) {
      showToast("Plan selected. You can change it while creating your listing.", "info");
      router.push(
        `/list-a-vehicle?planId=${encodeURIComponent(plan._id)}&planCategory=${encodeURIComponent(plan.category)}`
      );
      return;
    }

    if (plan?.category === "BULK_LISTING") {
      showToast("Plan selected. Continue the bulk listing flow.", "info");
      router.push(`/bulk-listing/choose-plan?planId=${encodeURIComponent(plan._id)}`);
      return;
    }

    if (plan?.category === "BUSINESS_PAGE") {
      showToast("Plan selected. Continue dealer setup.", "info");
      router.push(`/become-a-dealer/setup?planId=${encodeURIComponent(plan._id)}`);
    }
  };

  if (isLoading || !isAuthenticated) {
    return <PageLoader label="Checking your session..." />;
  }

  return (
    <div className="site-container py-10 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-[1120px] text-center">
        <h1 className="text-[28px] font-black leading-[1.12] text-slate-950 sm:text-[42px] lg:text-[52px]">
          Flexible <span className="italic text-[#2454ef]">Pricing plans</span> created to help dealers
          <span className="block">At every stage of their business</span>
        </h1>
      </div>

      <section className="mt-28">
        <PlanSectionHeading className="mb-5 text-center">
          Individual Listing Plans
        </PlanSectionHeading>

        <div className="rounded-xl border border-[#cfd7e3] bg-white px-5 py-7 shadow-[0_8px_16px_rgba(15,23,42,0.08)] sm:px-9">
          <VehicleTypeTabs
            options={individualVehicleOptions}
            activeValue={individualType}
            onChange={setIndividualType}
          />

          <PlanSectionDescription className="mb-7 text-center">
            Select the package that best fits your listing and reach more potential buyers.
          </PlanSectionDescription>

          <PlanCategorySection
            key={individualType}
            category={individualType}
            onSelectPlan={handleSelectPlan}
            showAddOnsAsInfo
          />
        </div>
      </section>

      <section className="mt-24">
        <PlanSectionHeading className="mb-5 flex items-center justify-center gap-3 text-center">
          Bulk Listing Plans
        </PlanSectionHeading>

        <div className="rounded-xl border border-[#cfd7e3] bg-white px-5 py-7 shadow-[0_8px_16px_rgba(15,23,42,0.08)] sm:px-9">
          <PlanSectionDescription className="mb-7 text-center">
            Select the package that best fits your listing and reach more potential buyers.
          </PlanSectionDescription>

          <PlanCategorySection
            category="BULK_LISTING"
            onSelectPlan={handleSelectPlan}
            showAddOnsAsInfo
          />
        </div>
      </section>

      <AdvertisementPlansSection
        onStartAdvertising={() => router.push("/profile/advertisements?create=1")}
      />

      <section className="mt-20">
        <div className="rounded-xl border border-[#cfd7e3] bg-white px-3 py-4 shadow-[0_8px_16px_rgba(15,23,42,0.08)] sm:px-5 lg:px-6">
          {/* <VehicleTypeTabs
            options={businessVehicleOptions}
            activeValue={businessType}
            onChange={setBusinessType}
          /> */}

          <PlanCategorySection
            key={businessType}
            category={businessType}
            onSelectPlan={handleSelectPlan}
            showAddOnsAsInfo
            variant="businessShowcase"
          />
        </div>
      </section>
    </div>
  );
};

const PricingPage = () => (
  <Suspense fallback={<PageLoader label="Loading pricing plans..." />}>
    <PricingPlansContent />
  </Suspense>
);

export default PricingPage;
