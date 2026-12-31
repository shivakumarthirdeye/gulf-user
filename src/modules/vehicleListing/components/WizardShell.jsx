"use client";

import { BriefcaseBusiness, Layers3, X, Car, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useListingWizard } from "../context/ListingWizardContext";
import { getStepLabel } from "../config/wizardSteps.config";
import WizardStepper from "./WizardStepper";
import OrderSummary from "./OrderSummary";

const WizardShell = ({ children }) => {
  const router = useRouter();
  const {
    listing,
    currentStep,
    currentStepPosition,
    totalSteps,
    listingFormType,
    isInitializing,
    initError,
    goToStep,
    saveDraft,
    showDraftSavedModal,
    dismissDraftSavedModal,
  } = useListingWizard();

  const progressPercent = Math.round((currentStepPosition / totalSteps) * 100);

  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const shellRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const [footerHeight, setFooterHeight] = useState(0);

  // The footer is rendered per-step (inside `children`) but positioned
  // absolutely against this shell so it can span the full modal width
  // (see WizardFooterNav.jsx). Because its height varies (stacked buttons
  // on narrow widths vs. a single row on wide ones) and its DOM node is
  // replaced every time the step changes, we re-locate it and measure its
  // real height after every render, then pad the scroll area to match so
  // content never sits underneath it and remains fully scrollable.
  //
  // Some steps (e.g. Category, while its options are still loading) don't
  // render the footer on first paint. A single querySelector on mount can
  // miss it entirely and leave footerHeight stuck at 0. A MutationObserver
  // watches for the footer node appearing/changing so we always pick it up.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;

    const shellNode = shellRef.current;
    if (!shellNode) return undefined;

    let resizeObserver;

    const attachToFooter = (footerNode) => {
      resizeObserver?.disconnect();

      if (!footerNode) {
        setFooterHeight(0);
        return;
      }

      const measureFooter = () => setFooterHeight(footerNode.offsetHeight);
      measureFooter();
      resizeObserver = new ResizeObserver(measureFooter);

      resizeObserver.observe(footerNode, { box: "border-box" });
    };

    attachToFooter(shellNode.querySelector("[data-wizard-footer]"));

    const mutationObserver = new MutationObserver(() => {
      attachToFooter(shellNode.querySelector("[data-wizard-footer]"));
    });

    mutationObserver.observe(shellNode, { childList: true, subtree: true });

    return () => {
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [currentStep]);

  const handleClose = () => {
    setShowExitConfirm(true);
  };

  const confirmExit = () => {
    router.push("/profile/my-listings");
  };

  const handleSaveAsDraft = async () => {
    await saveDraft();
  };

  const mobileFooterSpace = footerHeight || 112;

  if (isInitializing) {
    return (
      <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
        <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-5 shadow-xl">
          <Loader2 size={20} className="animate-spin text-blue-600" />
          <span className="text-sm font-medium text-slate-700">
            Loading your listing...
          </span>
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
        <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
          <p className="text-sm font-medium text-red-600">{initError}</p>
          <button
            type="button"
            onClick={handleClose}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-0 sm:px-4 sm:py-6">
      <div
        ref={shellRef}
        className="@container relative flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl"
      >
        <div className="border-b border-slate-100 px-4 py-2 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white sm:h-9 sm:w-9">
                <Car size={16} className="sm:h-[18px] sm:w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-950">
                  List a Vehicle
                </p>
                <p className="truncate text-xs text-slate-500">
                  Step {currentStepPosition} of {totalSteps} — {getStepLabel(currentStep, listingFormType)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
              <Link
                href="/bulk-listing/choose-plan"
                className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 @2xl:flex"
              >
                <Layers3 size={14} />
                Bulk Listing
              </Link>

              <Link
                href="/become-a-dealer/setup"
                className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 @2xl:flex"
              >
                <BriefcaseBusiness size={14} />
                Dealer Page
              </Link>

              <div className="hidden items-center gap-2 @lg:flex">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {progressPercent}%
                </span>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="mt-2 sm:mt-4">
            <WizardStepper
              currentStep={currentStep}
              formType={listingFormType}
              onStepClick={goToStep}
            />
          </div>
        </div>

        <div className="hidden gap-2 border-b border-slate-100 px-5 py-3 sm:flex @2xl:hidden">
          <Link
            href="/bulk-listing/choose-plan"
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
          >
            <Layers3 size={14} />
            Bulk Listing
          </Link>
          <Link
            href="/become-a-dealer/setup"
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
          >
            <BriefcaseBusiness size={14} />
            Dealer Page
          </Link>
        </div>

        <div
          ref={scrollAreaRef}
          id="vehicle-listing-wizard-top"
          data-wizard-scroll-area
          style={{
            "--wizard-mobile-bottom-space": `${mobileFooterSpace + (currentStep < 10 ? 260 : 96)}px`,
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-[var(--wizard-mobile-bottom-space)] pt-3 sm:gap-6 sm:px-6 sm:pt-5 @5xl:flex-row @5xl:pb-0"
        >
          <div className="flex min-h-full min-w-0 flex-1 flex-col [&>*]:flex [&>*]:min-h-full [&>*]:flex-col">
            {children}
          </div>

          {currentStep < 10 && (
            <div className="hidden @5xl:block">
              <OrderSummary listing={listing} />
            </div>
          )}
        </div>

        {currentStep < 10 && (
          <div
            className="absolute inset-x-0 z-20 px-4 @5xl:hidden"
            style={{ bottom: mobileFooterSpace }}
          >
            <OrderSummary listing={listing} mobileDocked />
          </div>
        )}
      </div>

      {showExitConfirm && (
        <div data-localized-form className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">
              Exit this listing?
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Your progress has been saved as a draft. You can continue this
              listing anytime from <span className="font-medium">My Listings</span>.
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Keep Editing
              </button>

              <button
                type="button"
                onClick={confirmExit}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Exit &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showDraftSavedModal && (
        <div data-localized-form className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <span className="text-xl text-emerald-600">✓</span>
            </div>

            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Progress Saved
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              Your listing has been saved as a draft. You can continue anytime.
            </p>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={dismissDraftSavedModal}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Keep Editing
              </button>

              <Link
                href="/profile/my-listings"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Go to My Listings
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WizardShell;
