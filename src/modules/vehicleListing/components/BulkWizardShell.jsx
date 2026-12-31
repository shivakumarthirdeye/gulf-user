"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Car, Check, Loader2, X } from "lucide-react";

import { useBulkVehicleWizard } from "../context/BulkVehicleWizardContext";
import { getWizardSteps } from "../config/wizardSteps.config";

const BULK_STEPS = [1, 2, 4, 5, 6, 7, 8, 9];

const BulkWizardShell = ({ children }) => {
  const router = useRouter();
  const {
    currentStepPosition,
    totalSteps,
    listingFormType,
    isInitializing,
    initError,
    saveDraft,
  } = useBulkVehicleWizard();

  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const progressPercent = Math.round((currentStepPosition / totalSteps) * 100);
  const stepLabels = getWizardSteps(listingFormType)
    .filter((step) => BULK_STEPS.includes(step.step))
    .map((step, index) => ({ position: index + 1, label: step.label }));
  const exitBulkListing = () => {
    router.push("/profile/my-listings");
  };

  if (isInitializing) {
    return (
      <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
        <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-5 shadow-xl">
          <Loader2 size={20} className="animate-spin text-blue-600" />
          <span className="text-sm font-medium text-slate-700">Loading vehicle...</span>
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
            onClick={() => saveDraft()}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Back to All Listings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-0 sm:px-4 sm:py-6">
      <div className="relative flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl">
        <div className="border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white sm:h-9 sm:w-9">
                <Car size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-950">Add Vehicle to Bulk Listing</p>
                <p className="truncate text-xs text-slate-500">
                  Step {currentStepPosition} of {totalSteps} —{" "}
                  {stepLabels.find((s) => s.position === currentStepPosition)?.label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-2 sm:flex">
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500">{progressPercent}%</span>
              </div>

              <button
                type="button"
                onClick={() => setShowExitConfirm(true)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="mt-4 sm:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                {progressPercent}%
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-1.5">
              {stepLabels.map((step) => {
                const isCompleted = step.position < currentStepPosition;
                const isActive = step.position === currentStepPosition;

                return (
                  <span
                    key={step.position}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-6 bg-blue-600"
                        : isCompleted
                        ? "w-2 bg-emerald-500"
                        : "w-2 bg-slate-200"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-4 hidden items-center gap-1 overflow-x-auto pb-1 sm:flex">
            {stepLabels.map((step, index) => {
              const isCompleted = step.position < currentStepPosition;
              const isActive = step.position === currentStepPosition;
              const isLast = index === stepLabels.length - 1;

              return (
                <div key={step.position} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-all duration-300 ${
                        isCompleted
                          ? "bg-emerald-500 text-white"
                          : isActive
                          ? "bg-blue-600 text-white ring-4 ring-blue-100"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {isCompleted ? <Check size={13} strokeWidth={3} /> : step.position}
                    </div>
                    <span
                      className={`mt-1 hidden whitespace-nowrap text-[10px] font-medium sm:block ${
                        isActive ? "text-blue-600" : isCompleted ? "text-slate-600" : "text-slate-400"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>

                  {!isLast && (
                    <div
                      className={`mx-1 h-0.5 w-4 shrink-0 transition-all duration-300 sm:w-8 ${
                        isCompleted ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div
          id="vehicle-listing-wizard-top"
          data-wizard-scroll-area
          className="flex-1 overflow-y-auto px-4 pb-56 pt-4 sm:px-6 sm:py-5"
        >
          <div className="flex min-h-full flex-col [&>*]:flex [&>*]:min-h-full [&>*]:flex-col">
            {children}
          </div>
        </div>
      </div>

      {showExitConfirm && (
        <div data-localized-form className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Exit bulk listing?</h3>
            <p className="mt-2 text-sm text-slate-500">
              Your progress has been saved. You can continue this bulk listing anytime from
              My Listings.
            </p>

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Keep Editing
              </button>

              <button
                type="button"
                onClick={exitBulkListing}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Exit Bulk Listing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkWizardShell;
