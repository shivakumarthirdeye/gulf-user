"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Clock3, Store, X } from "lucide-react";

import useDealerOnboarding from "../hooks/useDealerOnboarding";
import { dealerApi, verifyTapPaymentApi } from "../api/dealerApi";
import {
  clearPendingPaymentRedirect,
  getPendingPaymentRedirect,
  handleTapReturnInPaymentWindow,
  redirectToPaymentUrl,
  subscribeTapPaymentReturn,
} from "@/modules/payment/paymentPopup";
import { useToast } from "@/context/ToastContext";
import { validateRequiredStepsThrough } from "../validation/dealerValidation";
import DealerSetupShell from "./DealerSetupShell";
import OrderSummary from "./OrderSummary";
import ProfileCompletionCard from "./ProfileCompletionCard";

import BusinessInfoStep from "./steps/BusinessInfoStep";
import BrandingStep from "./steps/BrandingStep";
import LocationStep from "./steps/LocationStep";
import BusinessHoursStep from "./steps/BusinessHoursStep";
import PreviewStep from "./steps/PreviewStep";
import PlanStep from "./steps/PlanStep";
import ReviewStep from "./steps/ReviewStep";
import PaymentStep from "./steps/PaymentStep";
import DoneStep from "./steps/DoneStep";

const TOTAL_STEPS = 9;

function DealerOnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const {
    draft,
    loading,
    saving,
    updateDraft,
    persist,
    submit,
    resubmit,
    reloadDraft,
  } = useDealerOnboarding();

  const [currentStep, setCurrentStep] = useState(1);
  const [stepInitialized, setStepInitialized] = useState(false);
  const [errors, setErrors] = useState({});
  const [savedMessage, setSavedMessage] = useState("");
  const [planAvailability, setPlanAvailability] = useState({
    loading: true,
    plans: [],
    error: "",
  });
  const pendingPaymentRedirect = getPendingPaymentRedirect();
  const paymentReturnStep = searchParams.get("step");
  const paymentReturnStatus = searchParams.get("paymentStatus");
  const shouldOpenDoneAfterPayment =
    paymentReturnStep === "done" && paymentReturnStatus === "CAPTURED";

  const dealerStatus = String(draft?.status || "").toUpperCase();
  const isCorrectionMode =
    dealerStatus === "REJECTED" || dealerStatus === "INCOMPLETE";
  const reviewReason = draft?.adminReview?.reason || "";
  const reviewNote = draft?.adminReview?.note || "";
  const isSubmittedOrApproved =
    dealerStatus === "APPROVED" || dealerStatus === "PENDING_VERIFICATION";
  const isTradeLicenseUploadPending = Boolean(
    draft?.business?.tradeLicenseUploadPending
  );
  const closeDealerComingSoon = () => {
    if (typeof window !== "undefined") {
      window.location.assign("/profile");
      return;
    }

    router.push("/profile");
  };

  /*
    Restore saved step
  */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let isMounted = true;

    const loadPlanAvailability = async () => {
      try {
        const plans = await dealerApi.getPlans();

        if (isMounted) {
          setPlanAvailability({
            loading: false,
            plans: Array.isArray(plans) ? plans : [],
            error: "",
          });
        }
      } catch (error) {
        if (isMounted) {
          setPlanAvailability({
            loading: false,
            plans: [],
            error:
              error.response?.data?.message ||
              error.message ||
              "Unable to load dealer plans",
          });
        }
      }
    };

    void loadPlanAvailability();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!stepInitialized && draft) {
      if (shouldOpenDoneAfterPayment) {
        setCurrentStep(9);
        setStepInitialized(true);
        clearPendingPaymentRedirect();
        void reloadDraft();
        return;
      }

      // If dealer is already submitted, open the final step
      const status = String(draft.status || "").toUpperCase();

      if (status === "APPROVED" || status === "PENDING_VERIFICATION") {
        setCurrentStep(9);
        setStepInitialized(true);
        return;
      }

      const savedStep = Number(draft.currentStep);
      const hasSelectedPlan = Boolean(draft.selectedPlan?.plan);

      if (!hasSelectedPlan) {
        setCurrentStep(1);
        setStepInitialized(true);
        return;
      }

      if (status === "REJECTED" || status === "INCOMPLETE") {
        setCurrentStep(savedStep >= 1 && savedStep <= 7 ? savedStep : 1);
      } else if (savedStep >= 1 && savedStep <= TOTAL_STEPS) {
        setCurrentStep(savedStep);
      }

      setStepInitialized(true);
    }
  }, [draft, reloadDraft, shouldOpenDoneAfterPayment, stepInitialized]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (currentStep !== 9 || typeof window === "undefined") {
      return;
    }

    const setupPath = "/become-a-dealer/setup";
    const lockFinalStep = () => {
      setCurrentStep(9);

      if (window.location.pathname === setupPath) {
        window.history.pushState({ dealerSetupDone: true }, "", setupPath);
      }
    };

    window.history.replaceState({ dealerSetupDone: true }, "", setupPath);
    window.history.pushState({ dealerSetupDone: true }, "", setupPath);
    window.addEventListener("popstate", lockFinalStep);

    return () => {
      window.removeEventListener("popstate", lockFinalStep);
    };
  }, [currentStep]);

  /*
    Verify Tap payment
  */
  useEffect(() => {
    const verifyPayment = async (tapId, { replaceUrl = false } = {}) => {
      try {
        const payment = await verifyTapPaymentApi(tapId);

        if (payment.status !== "CAPTURED") {
          showToast(
            payment.failureReason || "Payment was not completed.",
            "error"
          );
          return;
        }

        showToast("Dealer payment completed successfully!", "success");

        await reloadDraft();
        clearPendingPaymentRedirect();

        setCurrentStep(9);
        setStepInitialized(true);
      } catch (error) {
        showToast(
          error.response?.data?.message || "Unable to verify payment",
          "error"
        );
      } finally {
        if (replaceUrl) {
          router.replace("/become-a-dealer/setup");
        }
      }
    };

    const tapId = searchParams.get("tap_id");

    if (tapId && handleTapReturnInPaymentWindow(tapId)) {
      return;
    }

    const handleVerifiedPayment = async () => {
      showToast("Dealer payment completed successfully!", "success");
      await reloadDraft();
      clearPendingPaymentRedirect();
      setCurrentStep(9);
      setStepInitialized(true);
    };

    const unsubscribe = subscribeTapPaymentReturn((returnedTapId, returnedPayment = null) => {
      if (
        returnedPayment?.purpose === "DEALER_SUBSCRIPTION" &&
        returnedPayment?.status === "CAPTURED"
      ) {
        void handleVerifiedPayment();
        return;
      }

      void verifyPayment(returnedTapId);
    });

    if (tapId) {
      void verifyPayment(tapId, { replaceUrl: true });
    }

    return unsubscribe;
  }, [reloadDraft, router, searchParams, showToast]);

  /*
    Loading
  */
  if (loading || !draft || planAvailability.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950/70">
        <div className="rounded-xl bg-white px-6 py-4 text-sm text-slate-600">
          Loading dealer setup...
        </div>
      </div>
    );
  }

  const isDealerComingSoon =
    !isSubmittedOrApproved &&
    !isCorrectionMode &&
    planAvailability.plans.length > 0 &&
    planAvailability.plans.every((plan) => plan.isSelectable === false);

  if (isDealerComingSoon) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm">
        <section className="relative w-full max-w-[560px] overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-2xl">
          <button
            type="button"
            onClick={closeDealerComingSoon}
            className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
            aria-label="Close dealer setup"
          >
            <X size={18} />
          </button>

          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-6 py-7 text-white sm:px-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-white ring-1 ring-white/20">
              <Store size={24} />
            </span>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-black uppercase tracking-wide text-amber-200 ring-1 ring-amber-300/20">
              <Clock3 size={14} />
              Coming Soon
            </p>
            <h1 className="mt-4 pr-10 text-2xl font-black leading-tight sm:text-3xl">
              Dealer Setup is coming soon in {planAvailability.plans[0]?.countryName || "your country"}
            </h1>
          </div>

          <div className="px-6 py-6 sm:px-8">
            <p className="text-sm font-medium leading-6 text-slate-600">
              Dealer dashboard and business showcase plans are not active for your registered country yet.
              You can continue using individual free listings until dealer plans launch there.
            </p>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
              Your country is locked from your registered phone number. Admin can launch this later by adding country pricing and setting the plan status to Active.
            </div>

            <button
              type="button"
              onClick={closeDealerComingSoon}
              className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-black text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <ArrowLeft size={18} />
              Back to Profile
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (planAvailability.error && !isSubmittedOrApproved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-semibold text-red-700">
          {planAvailability.error}
        </div>
      </div>
    );
  }

  /*
    NEXT
  */
  const handleNext = async () => {
    const result = validateRequiredStepsThrough(currentStep, draft);

    if (!result.isValid) {
      setErrors(result.errors);

      if (result.invalidStep && result.invalidStep !== currentStep) {
        setCurrentStep(result.invalidStep);
      }

      showToast("Please fill the required fields in this step", "error");
      return;
    }

    try {
      if (isCorrectionMode && currentStep === 7) {
        await persist({
          ...draft,
          currentStep,
          status: draft.status,
        });

        await resubmit();
        setErrors({});
        showToast("Dealer application resubmitted for review", "success");
        setCurrentStep(9);
        return;
      }

      // STEP 8 -> FINAL SUBMIT
      if (currentStep === 8) {
        // Prevent duplicate submission/payment
        if (
          draft.status === "APPROVED" ||
          draft.status === "PENDING_VERIFICATION"
        ) {
          setCurrentStep(9);
          return;
        }

        const submitResult = await submit();

        if (submitResult?.paymentRedirectStarted) {
          return;
        }

        if (submitResult?.payment?.redirectUrl) {
          if (submitResult.completedPayment?.status === "CAPTURED") {
            setErrors({});
            setCurrentStep(9);
            return;
          }

          if (submitResult.completedPayment) {
            setErrors({
              payment:
                submitResult.completedPayment.failureReason ||
                "Payment was not completed.",
            });
            return;
          }

          setErrors({
            payment:
              "Payment is still pending. Please refresh after completion.",
          });
          return;
        }

        setErrors({});
        setCurrentStep(9);

        return;
      }

      const nextStep = isCorrectionMode
        ? Math.min(currentStep + 1, 7)
        : Math.min(currentStep + 1, TOTAL_STEPS);

      await persist({
        ...draft,
        currentStep: nextStep,
      });

      setErrors({});
      setCurrentStep(nextStep);
    } catch (error) {
      console.error(error);
      showToast(
        error.response?.data?.message ||
          error.message ||
          "Unable to continue dealer setup",
        "error"
      );
    }
  };

  /*
    BACK
  */
  const handlePrevious = async () => {
    setErrors({});

    const previousStep = Math.max(currentStep - 1, 1);

    setCurrentStep(previousStep);

    try {
      await persist({
        currentStep: previousStep,
      });
    } catch (error) {
      console.error("Failed updating previous step", error);
    }
  };

  /*
    SAVE DRAFT
  */
  const handleSaveDraft = async () => {
    try {
      await persist({
        ...draft,
        currentStep,
        status: isCorrectionMode ? draft.status : "DRAFT",
      });

      setSavedMessage("Draft saved");

      setTimeout(() => {
        setSavedMessage("");
      }, 2000);
    } catch (error) {
      console.error("Save draft failed:", error);
    }
  };

  /*
    RENDER CURRENT STEP
  */
  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <PlanStep
            draft={draft}
            updateDraft={updateDraft}
            persist={persist}
            errors={errors}
            isPlanLocked={isCorrectionMode}
          />
        );

      case 2:
        return (
          <BusinessInfoStep
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
            plans={planAvailability.plans}
          />
        );

      case 3:
        return (
          <BrandingStep
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
            plans={planAvailability.plans}
          />
        );

      case 4:
        return (
          <LocationStep
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
          />
        );

      case 5:
        return (
          <BusinessHoursStep
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
          />
        );

      case 6:
        return <PreviewStep draft={draft} dealerId={draft._id} />;

      case 7:
        return <ReviewStep draft={draft} plans={planAvailability.plans} />;

      case 8:
        return (
          <PaymentStep
            draft={draft}
            updateDraft={updateDraft}
            errors={errors}
            plans={planAvailability.plans}
          />
        );

      case 9:
        return <DoneStep draft={draft} />;

      default:
        return null;
    }
  };

  return (
    <DealerSetupShell
      currentStep={currentStep}
      saving={saving || isTradeLicenseUploadPending}
      reviewFeedback={
        isCorrectionMode ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 sm:px-6">
            <div className="flex flex-col gap-1 text-sm text-amber-900">
              <p className="font-bold">
                {dealerStatus === "REJECTED"
                  ? "Application rejected"
                  : "More information required"}
              </p>
              {reviewReason && (
                <p>
                  <span className="font-semibold">Reason:</span>{" "}
                  {reviewReason}
                </p>
              )}
              {reviewNote && (
                <p>
                  <span className="font-semibold">Admin note:</span>{" "}
                  {reviewNote}
                </p>
              )}
              <p className="text-xs font-semibold text-amber-800">
                Update the requested details and resubmit. Your selected plan
                and completed payment are locked.
              </p>
            </div>
          </div>
        ) : null
      }
      onClose={() => {
        if (currentStep === 9) {
          router.push("/profile");
          return;
        }

        router.back();
      }}
      onPrevious={handlePrevious}
      onSaveDraft={handleSaveDraft}
      onNext={handleNext}
      onDone={() => router.push("/profile")}
      profileSummary={
        currentStep >= 2 && currentStep <= 4 ? (
          <ProfileCompletionCard draft={draft} />
        ) : null
      }
      orderSummary={<OrderSummary draft={draft} />}
    >
      {renderStep()}

      {currentStep === 8 && pendingPaymentRedirect?.redirectUrl ? (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => redirectToPaymentUrl(pendingPaymentRedirect)}
            className="text-sm font-bold text-blue-600 underline"
          >
            Payment window didn&apos;t open? Continue here
          </button>
        </div>
      ) : null}

      {savedMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {savedMessage}
        </div>
      )}
    </DealerSetupShell>
  );
}

export default function DealerOnboarding() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-950/70">
          <div className="rounded-xl bg-white px-6 py-4 text-sm text-slate-600">
            Loading dealer setup...
          </div>
        </div>
      }
    >
      <DealerOnboardingContent />
    </Suspense>
  );
}
