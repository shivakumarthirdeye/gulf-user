"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Video } from "lucide-react";

import { useListingWizard } from "../../context/ListingWizardContext";
import { useLanguage } from "@/context/LanguageContext";
import MarketplaceCard from "@/components/cards/MarketplaceCard";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import {
  formatServicePrice,
  getServiceCountryCurrencyByName,
} from "@/constants/serviceLocations";
import { purchasePlanApi } from "@/modules/subscription/api/userSubscriptionApi";
import { getMyWalletApi } from "@/modules/wallet/api/walletApi";
import { getListingByIdApi } from "../../api/vehicleListingApi";
import {
  clearPendingPaymentRedirect,
  getPendingPaymentRedirect,
  redirectToPaymentUrl,
} from "@/modules/payment/paymentPopup";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import {
  planCardTitleClass,
  planLabelTextClass,
} from "@/modules/subscription/components/PlanTypography";
import WizardFooterNav from "../WizardFooterNav";

const formatPrice = (value, currency) =>
  `${currency} ${Number(value || 0).toFixed(2)}`;

const hasAddOn = (addOns, keyword) =>
  addOns.some((addOn) =>
    String(addOn.planNameSnapshot || "")
      .toLowerCase()
      .includes(keyword),
  );

const Step10Review = ({ useWizardHook = useListingWizard, onBusyChange }) => {
  const { listing, isSaving, goPrevious, saveDraft, saveStep, submitListing } =
    useWizardHook();
  const { st } = useLanguage();
  const searchParams = useSearchParams();
  const autoSubmitStartedRef = useRef(false);
  const submissionInFlight = useRef(false);

  const [isAccepted, setIsAccepted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  useEffect(() => { onBusyChange?.(isPaying); }, [isPaying, onBusyChange]);
  const [wallet, setWallet] = useState(null);
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  const [useWalletBalance, setUseWalletBalance] = useState(false);

  const vehicleInfo = listing?.vehicleInfo || {};
  const pricing = listing?.pricing || {};
  const planSnapshot = listing?.planLimitsSnapshot;
  const addOns = listing?.addOns || [];
  const fallbackAddOnCurrency = addOns.find(
    (addOn) => addOn.currencySnapshot || addOn.currency,
  );
  const selectedCurrency =
    planSnapshot?.currencySnapshot ||
    pricing.currency ||
    fallbackAddOnCurrency?.currencySnapshot ||
    fallbackAddOnCurrency?.currency ||
    getServiceCountryCurrencyByName(listing?.location?.country);
  const getAddOnCurrency = (addOn) =>
    addOn.currencySnapshot || addOn.currency || selectedCurrency;
  const walletCurrency = wallet?.currency || selectedCurrency;
  const isResubmissionPaymentRequired = Boolean(
    listing?.resubmissionPaymentRequired,
  );
  const isCorePlanAlreadyPaid = Boolean(
    (listing?.subscriptionUsed || listing?.listingPlanPurchase) &&
      !isResubmissionPaymentRequired,
  );
  const unpaidAddOns = addOns.filter((addOn) => !addOn.subscriptionId);
  const corePlanBaseAmount = Number(
    planSnapshot?.basePriceSnapshot ?? planSnapshot?.priceSnapshot ?? 0,
  );
  const corePlanTaxAmount = Number(planSnapshot?.vatAmountSnapshot || 0);
  const corePlanAmount = Number(
    planSnapshot?.finalPriceSnapshot ?? corePlanBaseAmount + corePlanTaxAmount,
  );
  const corePlanTaxLabel = `${planSnapshot?.taxNameSnapshot || "VAT"} (${Number(
    planSnapshot?.vatPercentageSnapshot || 0,
  )}%)`;
  const getAddOnBaseAmount = (addOn) =>
    Number(addOn.basePriceSnapshot ?? addOn.priceSnapshot ?? 0);
  const getAddOnTaxAmount = (addOn) => Number(addOn.vatAmountSnapshot || 0);
  const getAddOnTotalAmount = (addOn) =>
    Number(
      addOn.finalPriceSnapshot ??
        addOn.priceSnapshot ??
        getAddOnBaseAmount(addOn) + getAddOnTaxAmount(addOn),
    );
  const addOnsAmount = addOns.reduce(
    (sum, addOn) => sum + getAddOnTotalAmount(addOn),
    0,
  );
  const selectedAddOnPlanIds = addOns
    .map((addOn) => addOn.planId)
    .filter(Boolean)
    .map((planId) => String(planId));
  const totalAmount =
    (isCorePlanAlreadyPaid ? 0 : corePlanAmount) +
    unpaidAddOns.reduce((sum, addOn) => sum + getAddOnTotalAmount(addOn), 0);
  const walletBalance = Number(wallet?.balance || 0);
  const walletAmountUsed = useWalletBalance
    ? Math.min(walletBalance, totalAmount)
    : 0;
  const onlineAmountDue = Math.max(0, totalAmount - walletAmountUsed);
  const fallbackRedirect = getPendingPaymentRedirect();
  const returnedPaymentStatus = searchParams.get("paymentStatus");
  const returnedPurchaseId = searchParams.get("listingPlanPurchaseId");

  const formType = listing?.category?.vehicleFormType || "CAR";
  const isSpecialNumber = formType === "SPECIAL_NUMBER";
  const accuracyLabel = isSpecialNumber
    ? "plate information"
    : "vehicle information";

  const [previewPublishedAt] = useState(() => new Date().toISOString());

  const previewLocation = [listing?.location?.city, listing?.location?.country]
    .filter(Boolean)
    .join(", ");

  // Wizard listing ko search-result listing jaisa shape de rahe hain,
  // taaki same getListingCardMeta / getListingCardTitle use ho sake.
  const previewListing = {
    ...vehicleInfo,
    id: listing?._id,
    brand: vehicleInfo.brand?.name || vehicleInfo.brandOther || vehicleInfo.brand,
    model: vehicleInfo.catalogModel?.name || vehicleInfo.catalogModelOther || vehicleInfo.model,
    year: vehicleInfo.manufacturingYear,
    condition: listing?.condition,
    price: pricing.price,
    listingType: listing?.listingType,
    rentalPrices: pricing.rentalPrices,
    location: previewLocation,
  };

  const previewMeta = getListingCardMeta(listing || {});
  const previewTitle =
    getListingCardTitle(listing || {}) ||
    vehicleInfo.title ||
    "Untitled Listing";
  const previewSellerName =
    listing?.sellerType === "dealer" || listing?.sellerType === "admin"
      ? listing?.dealerName ||
        listing?.seller?.companyName ||
        listing?.seller?.businessName ||
        listing?.seller?.name ||
        vehicleInfo.sellerName ||
        st("Verified seller")
      : vehicleInfo.sellerName ||
        listing?.seller?.fullName ||
        listing?.seller?.name ||
        st("Private seller");

  const getPaidPurchaseIdFromLatestListing = async () => {
    if (!listing?._id) return "";

    const latestListing = await getListingByIdApi(listing._id);
    return (
      latestListing?.listingPlanPurchase?._id ||
      latestListing?.listingPlanPurchase ||
      ""
    );
  };

  useEffect(() => {
    if (totalAmount <= 0 || isCorePlanAlreadyPaid) return undefined;

    let isActive = true;

    Promise.resolve()
      .then(() => {
        if (isActive) setIsWalletLoading(true);
        return getMyWalletApi();
      })
      .then((walletData) => {
        if (isActive) setWallet(walletData || null);
      })
      .catch(() => {
        if (isActive) setWallet(null);
      })
      .finally(() => {
        if (isActive) setIsWalletLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [isCorePlanAlreadyPaid, totalAmount]);

  useEffect(() => {
    const shouldAutoSubmit =
      returnedPaymentStatus === "CAPTURED" &&
      listing?._id &&
      !autoSubmitStartedRef.current;

    if (!shouldAutoSubmit) {
      return;
    }

    autoSubmitStartedRef.current = true;

    const finalizeAfterReturn = async () => {
      try {
        setSubmitError("");
        setPaymentMessage("Payment confirmed. Submitting listing...");
        setIsPaying(true);

        // Tap return already finalized the payment; this resumes the exact
        // submit step so the user does not need to press Submit again.
        if (
          !isCorePlanAlreadyPaid &&
          returnedPurchaseId &&
          !isResubmissionPaymentRequired
        ) {
          await saveStep(
            3,
            {
              listingPlanPurchaseId: returnedPurchaseId,
              addOnPlanIds: selectedAddOnPlanIds,
            },
            { advance: false },
          );
        }

        await submitListing();
        clearPendingPaymentRedirect();
      } catch (error) {
        setSubmitError(
          error.response?.data?.message ||
            error.message ||
            "Payment completed, but listing submission could not finish.",
        );
      } finally {
        setIsPaying(false);
        setPaymentMessage("");
      }
    };

    void finalizeAfterReturn();
  }, [
    isCorePlanAlreadyPaid,
    isResubmissionPaymentRequired,
    listing?._id,
    returnedPaymentStatus,
    returnedPurchaseId,
    saveStep,
    selectedAddOnPlanIds,
    submitListing,
  ]);

  const purchaseListingCheckout = async (planId, label) => {
    if (!planId) {
      throw new Error(
        `${label} is missing plan information. Please reselect your plan.`,
      );
    }

    if (!listing?._id) {
      throw new Error(
        "Listing draft is missing. Please save the listing and try again.",
      );
    }

    setPaymentMessage("Processing listing payment...");

    try {
      const result = await purchasePlanApi(planId, {
        listingId: listing._id,
        useWalletBalance,
      });

      if (result?.payment?.redirectUrl) {
        // Same-tab Tap handoff avoids popup blockers after the async listing
        // checkout request; the return page completes verification.
        redirectToPaymentUrl(result.payment);
        return "PAYMENT_REDIRECT_STARTED";
      }

      return (
        result?.listingPlanPurchase?._id ||
        result?.subscription?._id ||
        result?._id
      );
    } catch (error) {
      if (error.response?.status === 409) {
        const paidPurchaseId = await getPaidPurchaseIdFromLatestListing();

        if (paidPurchaseId) {
          return paidPurchaseId;
        }
      }
      throw error;
    }
  };

  const handleSubmit = async () => {
    if (submissionInFlight.current) return;
    if (!isAccepted) {
      setShowValidation(true);
      return;
    }

    submissionInFlight.current = true;
    setSubmitError("");
    setPaymentMessage("");
    setIsPaying(true);
    let redirectStarted = false;

    try {
      let subscriptionId =
        listing?.subscriptionUsed?._id || listing?.subscriptionUsed || "";
      let listingPlanPurchaseId =
        listing?.listingPlanPurchase?._id || listing?.listingPlanPurchase || "";

      if (!isCorePlanAlreadyPaid && totalAmount > 0) {
        listingPlanPurchaseId = await purchaseListingCheckout(
          String(planSnapshot?.planId || ""),
          planSnapshot?.planNameSnapshot || "listing plan",
        );

        if (listingPlanPurchaseId === "PAYMENT_REDIRECT_STARTED") {
          redirectStarted = true;
          return;
        }
      }

      if (
        !isCorePlanAlreadyPaid &&
        listingPlanPurchaseId &&
        !isResubmissionPaymentRequired
      ) {
        setPaymentMessage("Finalizing listing...");
        await saveStep(
          3,
          {
            ...(listingPlanPurchaseId
              ? { listingPlanPurchaseId }
              : { subscriptionId }),
            addOnPlanIds: selectedAddOnPlanIds,
          },
          { advance: false },
        );
      }

      await submitListing();
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to submit your listing";
      setSubmitError(message);
    } finally {
      if (!redirectStarted) {
        submissionInFlight.current = false;
        setIsPaying(false);
        setPaymentMessage("");
      }
    }
  };

  return (
    <div>
      <h2 className="text-lg font-bold text-slate-950">Review &amp; Submit</h2>
      <p className="mt-1 text-sm text-slate-500">
        This is how your listing will appear after it is published.
      </p>

      {/* Live listing-card preview (same MarketplaceCard as category/search page) */}
      <div
        className="pointer-events-none relative mx-auto mt-5 w-full max-w-[330px] select-none sm:max-w-[360px]"
        aria-hidden="true"
      >
        <MarketplaceCard
          image={listing?.media?.featuredImage?.url || "/images/car1.png"}
          href="#"
          isFeatured={hasAddOn(addOns, "feature")}
          isBumpedToTop={hasAddOn(addOns, "bump")}
          title={previewTitle}
          price={
            pricing.price
              ? formatServicePrice(pricing.price, {
                  currency: selectedCurrency,
                  listingType: listing?.listingType,
                  rentalPrices: pricing.rentalPrices,
                })
              : ""
          }
          priceDetails={{
            value: pricing.price,
            currency: selectedCurrency,
            listingType: listing?.listingType,
            rentalPrices: pricing.rentalPrices,
            isNegotiable: pricing.isNegotiable,
          }}
          isNegotiable={pricing.isNegotiable}
          meta={previewMeta}
          location={previewLocation || st("Location not shared")}
          seller={previewSellerName}
          sellerType={listing?.sellerType}
          sellerVerified={
            listing?.sellerType === "dealer" || listing?.sellerType === "admin"
          }
          views="0"
          publishedAt={previewPublishedAt}
          listingId={undefined}
          cta="View Details" // pehle null tha
          actions={true}
          className="rounded-lg"
        />

        {listing?.media?.video ? (
          <span className="pointer-events-none absolute right-2 top-2 z-20 flex items-center gap-1 rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] font-medium text-white sm:right-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs">
            <Video size={12} />
            Video
          </span>
        ) : null}
      </div>

      {/* Plan / payment summary */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={planCardTitleClass}>
              Price Plan: {planSnapshot?.planNameSnapshot || "—"}
            </p>
            <p className={planLabelTextClass}>
              {planSnapshot?.listingDurationSnapshot || "—"}
            </p>
          </div>
          <PlanPriceText as="p" size="xs" className="shrink-0 text-right">
            {isCorePlanAlreadyPaid ? "Covered · " : ""}
            {formatPrice(corePlanBaseAmount, selectedCurrency)}
          </PlanPriceText>
        </div>

        {planSnapshot?.vatEnabledSnapshot ? (
          <div className="mt-3 flex items-start justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2 text-xs">
            <span className={planLabelTextClass}>{corePlanTaxLabel}</span>
            <PlanPriceText as="span" size="xs" className="shrink-0">
              {formatPrice(corePlanTaxAmount, selectedCurrency)}
            </PlanPriceText>
          </div>
        ) : null}

        {addOns.length ? (
          <div className="mt-3 space-y-2">
            {addOns.map((addOn) => (
              <div
                key={
                  addOn.subscriptionId || addOn.planId || addOn.planNameSnapshot
                }
                className="flex flex-wrap items-start justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2 text-xs"
              >
                <span className={planLabelTextClass}>
                  Add-on: {addOn.planNameSnapshot}
                </span>
                <PlanPriceText as="span" size="xs" className="shrink-0">
                  {addOn.subscriptionId ? "Covered · " : ""}
                  {formatPrice(
                    getAddOnBaseAmount(addOn),
                    getAddOnCurrency(addOn),
                  )}
                </PlanPriceText>
                {addOn.vatEnabledSnapshot ? (
                  <span className="basis-full text-right text-[11px] font-semibold text-slate-500">
                    {addOn.taxNameSnapshot || "VAT"} (
                    {Number(addOn.vatPercentageSnapshot || 0)}%):{" "}
                    {formatPrice(
                      getAddOnTaxAmount(addOn),
                      getAddOnCurrency(addOn),
                    )}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs font-medium text-slate-400">
            Add-ons: None selected
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-4 rounded-lg bg-blue-50 px-3 py-2">
          <span className={planCardTitleClass}>Total Amount Paid</span>
          <PlanPriceText as="span" size="xs" tone="accent">
            {formatPrice(corePlanAmount + addOnsAmount, selectedCurrency)}
          </PlanPriceText>
        </div>

        {totalAmount > 0 && !isCorePlanAlreadyPaid ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={useWalletBalance}
                onChange={(event) => setUseWalletBalance(event.target.checked)}
                disabled={isWalletLoading || walletBalance <= 0}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
              />
              <span className="min-w-0 flex-1 text-sm font-medium text-slate-600">
                <span className="block font-bold text-slate-900">
                  Use wallet balance
                </span>
                {isWalletLoading
                  ? "Checking wallet balance..."
                  : walletBalance > 0
                    ? `Available ${formatPrice(walletBalance, walletCurrency)}. ${
                        useWalletBalance
                          ? `Wallet will cover ${formatPrice(walletAmountUsed, selectedCurrency)}${
                              onlineAmountDue > 0
                                ? ` and ${formatPrice(onlineAmountDue, selectedCurrency)} remains for card payment.`
                                : "."
                            }`
                          : "Select this to apply your wallet credit to this listing payment."
                      }`
                    : "No wallet balance available for this payment."}
              </span>
            </label>
          </div>
        ) : null}
      </div>

      {submitError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {submitError}
        </div>
      )}

      {paymentMessage && (
        <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          {paymentMessage}
        </div>
      )}

      {fallbackRedirect?.redirectUrl ? (
        <button
          type="button"
          onClick={() => redirectToPaymentUrl(fallbackRedirect)}
          className="mt-3 text-sm font-bold text-blue-600 underline"
        >
          Payment window didn&apos;t open? Continue here
        </button>
      ) : null}

      <div
        className={`mt-4 rounded-xl border p-3 transition-all duration-200 ${
          showValidation && !isAccepted
            ? "border-red-400 ring-2 ring-red-400 ring-offset-1"
            : "border-slate-200"
        }`}
      >
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={isAccepted}
            onChange={(e) => {
              setIsAccepted(e.target.checked);
              setShowValidation(false);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-slate-600">
            I confirm that the {accuracyLabel} is accurate and I accept the{" "}
            <Link
              href="/terms-and-conditions"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-blue-600 hover:underline"
            >
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-blue-600 hover:underline"
            >
              Listing Policy
            </Link>
            .
          </span>
        </label>
      </div>

      {showValidation && !isAccepted && (
        <p className="mt-2 text-xs font-medium text-red-600">
          Please accept the terms to submit your listing
        </p>
      )}

      <WizardFooterNav
        onPrevious={goPrevious}
        onSaveDraft={saveDraft}
        onNext={handleSubmit}
        isSaving={isSaving || isPaying}
        nextLabel={
          totalAmount > 0 && !isCorePlanAlreadyPaid
            ? onlineAmountDue > 0
              ? "Pay & Submit for Approval"
              : "Use Wallet & Submit"
            : "Submit for Approval"
        }
      />
    </div>
  );
};

export default Step10Review;
