"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  FileText,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { BulkListingProvider, useBulkListing } from "@/modules/vehicleListing/context/BulkListingContext";
import {
  getUsableSubscriptionsApi,
  purchasePlanApi,
  verifyTapPaymentApi,
} from "@/modules/subscription/api/userSubscriptionApi";
import {
  clearPendingPaymentRedirect,
  getPendingPaymentRedirect,
  handleTapReturnInPaymentWindow,
  redirectToPaymentUrl,
  subscribeTapPaymentReturn,
} from "@/modules/payment/paymentPopup";
import {
  submitBulkSessionApi,
  toggleBumpToTopApi,
} from "@/modules/vehicleListing/api/bulkListingApi";
import { useToast } from "@/context/ToastContext";
import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLocation } from "@/context/LocationContext";
import { deleteDraftListingApi } from "@/modules/vehicleListing/api/vehicleListingApi";
import ProtectedRoute from "@/routes/ProtectedRoute";

const formatPrice = (pricing, listingType, currency) =>
  formatServicePrice(pricing?.price, {
    currency,
    listingType,
    rentalPrices: pricing?.rentalPrices,
    emptyFallback: "—",
  });

const isBulkBumpSubscription = (subscription) =>
  subscription?.isAddOn &&
  (subscription.promotionTypeSnapshot === "BUMP_TO_TOP" ||
    /bump/i.test(subscription.planNameSnapshot || ""));

const findBulkCoreSubscription = (subscriptions, planOrSubscriptionId) =>
  (subscriptions || []).find(
    (subscription) =>
      !subscription.isAddOn &&
      (String(subscription._id) === String(planOrSubscriptionId) ||
        String(subscription.plan?._id || subscription.plan) === String(planOrSubscriptionId)),
  );

const getBulkSubmitErrorMessage = (error) => {
  const message = error.response?.data?.message || error.message || "";

  if (/Cannot read properties of null/i.test(message) || /Subscription plan not found/i.test(message)) {
    return "Unable to start payment for this plan. Please reselect the bulk listing plan and try again.";
  }

  return message || "Unable to complete bulk listing payment";
};

const ListingRow = ({
  currency,
  listing,
  onEdit,
  onBumpToggle,
  isBumping,
  onDelete,
  localBumped,
  showBumpOption,
}) => {
  const vehicleInfo = listing.vehicleInfo || {};
  const isPending = listing.status !== "DRAFT";
  const isBumped = Boolean(localBumped || listing.promotions?.isBumpedToTop || listing.bumpToTop?.isActive);

  return (
    <article className="overflow-hidden rounded-[16px] border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/60 px-4 py-3 sm:px-5">
        <p className="min-w-0 truncate text-base font-black text-slate-950">
            {vehicleInfo.title || "Untitled Listing"}
            {isPending && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                {listing.status === "PENDING_REVIEW" ? "Pending" : listing.status}
              </span>
            )}
          </p>
        <div className="flex shrink-0 items-center gap-3">
          {!isPending && (
            <>
              <button
                type="button"
                onClick={() => onEdit(listing._id)}
                className="inline-flex items-center gap-2 text-sm font-black text-blue-600 transition hover:text-blue-700"
              >
                Edit
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(listing)}
                className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 sm:block"
                aria-label="Delete draft"
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
        <div>
          <p className="text-xs font-medium text-slate-400">Category</p>
          <p className="mt-1 text-base font-semibold text-slate-950">
            {listing.category?.name || "—"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">Pricing</p>
          <p className="mt-1 text-base font-semibold text-slate-950">
            {formatPrice(listing.pricing, listing.listingType, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400">VIN Number</p>
          <p className="mt-1 text-base font-semibold text-slate-950">
            {vehicleInfo.vinNumber || "—"}
          </p>
        </div>

        {showBumpOption ? (
          <button
          type="button"
          onClick={() => onBumpToggle(listing)}
          disabled={isBumping}
            className={`flex items-center gap-2 justify-self-start text-base font-semibold transition disabled:cursor-wait disabled:opacity-60 md:justify-self-end ${
              isBumped
              ? "text-slate-950"
              : "text-slate-500"
            }`}
          >
            {isBumping ? (
            <Loader2 size={18} className="animate-spin text-blue-600" />
            ) : (
            <span
              className={`h-5 w-5 rounded-full border-[6px] ${
                isBumped ? "border-blue-600 bg-white" : "border-slate-300 bg-slate-300"
              }`}
            />
            )}
          Add Bump to Top
          </button>
        ) : null}
      </div>
    </article>
  );
};

const AllListingsContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedCountry } = useLocation();
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const {
    subscriptionId,
    listings,
    quota,
    isLoading,
    loadError,
    isSubmitting,
    refreshSession,
    startNewVehicle,
    editVehicle,
    submitSession,
  } = useBulkListing();

  const { showToast } = useToast();

  const [addOnSubscription, setAddOnSubscription] = useState(null);
  const [ownedSubscriptions, setOwnedSubscriptions] = useState([]);
  const [bumpingListingId, setBumpingListingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [pendingPaymentRedirect, setPendingPaymentRedirect] = useState(null);
  const autoSubmitStartedRef = useRef(false);

  const selectedAddOnPlanIds = useMemo(
    () => searchParams.getAll("addOnPlanIds"),
    [searchParams],
  );
  const returnedPaymentStatus = searchParams.get("paymentStatus");
  const resumeAction = searchParams.get("resumeAction");
  const closeBulkListing = () => {
    router.push("/profile/my-listings");
  };

  useEffect(() => {
    getUsableSubscriptionsApi("BULK_LISTING")
      .then((subs) => {
        setOwnedSubscriptions(subs || []);
        const bumpAddOn = (subs || []).find(isBulkBumpSubscription);
        setAddOnSubscription(bumpAddOn || null);
      })
      .catch(() => {
        setOwnedSubscriptions([]);
        setAddOnSubscription(null);
      });
  }, []);

  useEffect(() => {
    const currentTapId = new URL(window.location.href).searchParams.get("tap_id");

    if (currentTapId && handleTapReturnInPaymentWindow(currentTapId)) {
      return undefined;
    }

    const unsubscribe = subscribeTapPaymentReturn(async (tapId) => {
      try {
        await verifyTapPaymentApi(tapId);
      } catch {
        // The submit flow also polls payment status and surfaces errors there.
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const storedPayment = getPendingPaymentRedirect();

    if (
      storedPayment?.purpose === "USER_SUBSCRIPTION" &&
      storedPayment.subscriptionId &&
      storedPayment.subscriptionId !== subscriptionId
    ) {
      clearPendingPaymentRedirect();
    }
  }, [subscriptionId]);

  const handleBumpToggle = async (listing) => {
    const isBumped = Boolean(listing.promotions?.isBumpedToTop || listing.bumpToTop?.isActive);

    if (listing.status === "DRAFT") {
      const selectedAddOnPlanId = selectedAddOnPlanIds[0] || null;
      const bumpUsage = quota.bumpToTopUsage || null;

      if (!isBumped && !addOnSubscription && !selectedAddOnPlanId) {
        if (bumpUsage?.subscriptionId && bumpUsage.remaining === 0) {
          showToast(
            "This Bump to Top add-on has already been used on its allowed number of listings.",
            "error"
          );
          return;
        }

        showToast(
          "Please select the Bump to Top add-on from the plan screen first.",
          "error"
        );
        return;
      }

      setBumpingListingId(listing._id);
      try {
        await toggleBumpToTopApi(
          listing._id,
          addOnSubscription?._id || null,
          selectedAddOnPlanId,
        );
        await refreshSession({ silent: true });
      } catch (error) {
        showToast(
          error.response?.data?.message || "Unable to update Bump to Top",
          "error"
        );
      } finally {
        setBumpingListingId(null);
      }
      return;
    }

    if (!isBumped && !addOnSubscription) {
      showToast(
        "You don't own a Bump to Top add-on. Purchase one to use this feature.",
        "error"
      );
      return;
    }

    setBumpingListingId(listing._id);

    try {
      await toggleBumpToTopApi(listing._id, addOnSubscription?._id);
      await refreshSession({ silent: true });
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to update Bump to Top",
        "error"
      );
    } finally {
      setBumpingListingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    try {
      await deleteDraftListingApi(deleteTarget._id);
      showToast("Draft deleted", "success");
      setDeleteTarget(null);
      await refreshSession({ silent: true });
    } catch (error) {
      showToast(error.response?.data?.message || "Unable to delete draft", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const draftListings = useMemo(
    () => listings.filter((item) => item.status === "DRAFT"),
    [listings],
  );
  const draftListingIds = useMemo(
    () => draftListings.map((listing) => listing._id),
    [draftListings],
  );
  const ownedCoreSubscription = ownedSubscriptions.find(
    (sub) => !sub.isAddOn && String(sub._id) === String(subscriptionId)
  );
  const bumpUsage = quota.bumpToTopUsage || null;
  const showBumpOption = Boolean(
    addOnSubscription ||
    selectedAddOnPlanIds.length ||
    quota.selectedBumpCount ||
    bumpUsage?.totalChosen ||
    bumpUsage?.limit
  );
  const usedListingSlots = Number(quota.alreadyUsed || 0) + Number(quota.reservedCount ?? quota.draftCount ?? listings.length);
  const planName = quota.planName || listings[0]?.planLimitsSnapshot?.planNameSnapshot || "Bulk Plan";
  const maxListings = quota.maxListings ?? listings[0]?.planLimitsSnapshot?.activeListingCountSnapshot ?? null;
  const bumpedCount = bumpUsage?.totalChosen ?? quota.selectedBumpCount ?? listings.filter((item) =>
    Boolean(item.promotions?.isBumpedToTop || item.bumpToTop?.isActive)
  ).length;
  const bumpLimit = bumpUsage?.limit ?? addOnSubscription?.activeListingCountSnapshot;
  const progressPercent = maxListings
    ? Math.min(100, Math.round((usedListingSlots / maxListings) * 100))
    : 0;

  const handleFinalSubmit = useCallback(async () => {
    if (draftListings.length === 0) return;

    setIsPaying(true);

    const refreshBulkSubscriptions = async (preferredId = subscriptionId) => {
      const freshSubscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
      setOwnedSubscriptions(freshSubscriptions || []);

      const bumpSubscription = (freshSubscriptions || []).find(isBulkBumpSubscription);
      setAddOnSubscription(bumpSubscription || null);

      return {
        coreSubscription: findBulkCoreSubscription(freshSubscriptions, preferredId),
      };
    };

    if (ownedCoreSubscription) {
      try {
        await submitSession();
      } finally {
        setIsPaying(false);
      }
      return;
    }

    let redirectStarted = false;

    try {
      const result = await purchasePlanApi(subscriptionId, {
        useWalletBalance: false,
        addOnPlanIds: selectedAddOnPlanIds,
        bulkDraftListingIds: draftListingIds,
      });

      let paidSubscriptionId = result?.subscription?._id || result?._id || "";

      if (result?.payment?.redirectUrl) {
        // Same-tab Tap handoff keeps live checkout out of popup-blocker paths
        // while preserving return/webhook verification.
        setPendingPaymentRedirect({ ...result.payment, subscriptionId });
        redirectToPaymentUrl(result.payment, {
          resumeAction: "bulkSubmit",
          subscriptionId,
        });
        redirectStarted = true;
        return;
      }

      await refreshBulkSubscriptions(paidSubscriptionId || subscriptionId);
      clearPendingPaymentRedirect();
      showToast(`${draftListings.length} listing(s) submitted for review`, "success");
      router.push("/profile/my-listings");
    } catch (error) {
      if (error.response?.status === 409) {
        try {
          const { coreSubscription } =
            await refreshBulkSubscriptions(subscriptionId);

          if (coreSubscription?._id) {
            await submitBulkSessionApi(coreSubscription._id);
            showToast(`${draftListings.length} listing(s) submitted for review`, "success");
            router.push("/profile/my-listings");
            return;
          }
        } catch {
          // Fall through to the standard error toast below.
        }
      }

      showToast(
        getBulkSubmitErrorMessage(error),
        "error"
      );
    } finally {
      if (!redirectStarted) {
        setIsPaying(false);
      }
    }
  }, [
    draftListings.length,
    draftListingIds,
    ownedCoreSubscription,
    router,
    selectedAddOnPlanIds,
    showToast,
    submitSession,
    subscriptionId,
  ]);

  useEffect(() => {
    const shouldRedirectCompletedBulkPayment =
      returnedPaymentStatus === "CAPTURED" &&
      resumeAction === "bulkSubmit" &&
      !autoSubmitStartedRef.current;

    if (!shouldRedirectCompletedBulkPayment) {
      return;
    }

    autoSubmitStartedRef.current = true;
    clearPendingPaymentRedirect();
    showToast("Bulk listing payment completed. Listings submitted for review.", "success");
    router.replace("/profile/my-listings");
  }, [
    router,
    resumeAction,
    returnedPaymentStatus,
    showToast,
  ]);

  const storedPaymentRedirect = getPendingPaymentRedirect();
  const fallbackRedirect =
    pendingPaymentRedirect?.subscriptionId === subscriptionId
      ? pendingPaymentRedirect
      : storedPaymentRedirect?.subscriptionId === subscriptionId
        ? storedPaymentRedirect
        : null;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={26} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      </div>
    );
  }

  if (!subscriptionId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-3">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 text-center shadow-2xl sm:rounded-[28px] sm:p-8">
        <p className="text-sm text-slate-500">
          No bulk plan selected. Please choose a plan first.
        </p>
        <Link
          href="/bulk-listing/choose-plan"
          className="mt-4 inline-flex rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Choose a Plan
        </Link>
      </div>
      </div>
    );
  }

  return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-2 py-2 sm:px-5 sm:py-4">
      <section className="flex h-[calc(100dvh-16px)] w-full max-w-[1180px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:h-auto sm:max-h-[94vh] sm:rounded-[22px]">
        <header className="border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white sm:h-12 sm:w-12">
                <Car size={24} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-black text-slate-950 sm:text-lg">List Multiple Vehicles</p>
                <p className="truncate text-xs text-slate-500 sm:text-sm">Step 1 of 11 — Category</p>
              </div>
            </div>

            <div className="ml-auto hidden items-center gap-4 sm:flex">
              <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-100 lg:w-56">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-sm font-black text-slate-500">{progressPercent}%</span>
            </div>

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
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-xl font-black text-slate-950 sm:text-2xl lg:text-3xl">
                Plan Chosen - {planName}
              </h1>
              <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium text-slate-500 lg:text-base">
                <span>
                  ( {usedListingSlots}/{maxListings ?? "∞"} ) Vehicles Chosen
                </span>
                {bumpLimit !== null && bumpLimit !== undefined && (
                  <span>
                    ({bumpedCount}/{bumpLimit}) Bump to Top Chosen
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={startNewVehicle}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 sm:w-auto lg:mt-1"
            >
              <Plus size={22} />
              Add New Listing
            </button>
            {fallbackRedirect?.redirectUrl ? (
              <button
                type="button"
                onClick={() =>
                  redirectToPaymentUrl(fallbackRedirect, {
                    resumeAction: "bulkSubmit",
                    subscriptionId,
                  })
                }
                className="text-sm font-bold text-blue-600 underline"
              >
                Payment window didn&apos;t open? Continue here
              </button>
            ) : null}
          </div>

      {quota.remaining !== null && quota.remaining === 0 && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-700">
          You have reached your plan&apos;s listing limit. Delete a draft or upgrade your plan to add more.
        </div>
      )}

      <div className="mt-5 space-y-4">
        {listings.map((listing) => (
          <ListingRow
            key={listing._id}
            currency={selectedCurrency}
            listing={listing}
            onEdit={(id) => editVehicle(id)}
            onBumpToggle={handleBumpToggle}
            isBumping={bumpingListingId === listing._id}
            onDelete={(item) => setDeleteTarget(item)}
            localBumped={false}
            showBumpOption={showBumpOption}
          />
        ))}

        {listings.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
            No vehicles added yet. Click &quot;Add New Listing&quot; to get started.
          </div>
        )}
      </div>
        </div>

        <footer className="border-t border-slate-200 bg-white">
          <div className="flex flex-col gap-3 px-5 py-4 sm:px-8 md:flex-row md:items-center md:justify-between">
            <button
              type="button"
              onClick={closeBulkListing}
              className="flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 text-sm font-black text-slate-400 transition hover:bg-slate-50"
            >
              <ArrowLeft size={22} />
              Previous
            </button>
            <button
              type="button"
              onClick={() => showToast("Progress saved", "success")}
              className="flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-5 text-sm font-black text-slate-700 transition hover:bg-slate-50"
            >
              <FileText size={22} />
              Save as Draft
            </button>
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting || isPaying || draftListings.length === 0}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-black text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {(isSubmitting || isPaying) && <Loader2 size={18} className="animate-spin" />}
              {ownedCoreSubscription ? "Submit" : "Pay & Submit"}
              <ArrowRight size={22} />
            </button>
          </div>
        </footer>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Delete this draft?</h3>
            <p className="mt-2 text-sm text-slate-500">
              &quot;{deleteTarget.vehicleInfo?.title || "This draft"}&quot; will be permanently
              deleted and its slot will be freed up.
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting && <Loader2 size={14} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      </section>
    </main>
  );
};

const AllListingsPage = () => {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <BulkListingProvider>
          <AllListingsContent />
        </BulkListingProvider>
      </Suspense>
    </ProtectedRoute>
  );
};

export default AllListingsPage;
