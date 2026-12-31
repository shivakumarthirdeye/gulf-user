"use client";

// src/modules/dealer/components/OnboardingFooter.jsx
export default function OnboardingFooter({
  currentStep,
  saving,
  isCorrectionMode = false,
  onPrevious,
  onSaveDraft,
  onNext,
  onDone,
}) {
  const isFirstStep = currentStep === 1;
  const isDoneStep = currentStep === 9;

  if (isDoneStep) {
    return (
      <div className="flex justify-end border-t border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
        <button
          type="button"
          onClick={onDone}
          className="w-full rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 hover:opacity-90 sm:w-auto"
        >
          Go to My Profile →
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-white/95 px-4 py-3 shadow-[0_-10px_24px_rgba(15,23,42,0.06)] backdrop-blur sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-4 sm:shadow-none">
      <button
        type="button"
        onClick={onPrevious}
        disabled={isFirstStep}
        className="order-2 h-11 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 disabled:opacity-40 sm:order-none sm:h-auto sm:w-auto sm:px-6 sm:py-2.5"
      >
        ← Previous
      </button>

      <div className="contents sm:flex sm:items-center sm:gap-3">
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={saving}
          className="order-3 h-11 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-600 disabled:opacity-50 sm:order-none sm:h-auto sm:px-5 sm:py-2.5"
        >
          Save as Draft
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={saving}
          className="order-1 col-span-2 h-11 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 hover:opacity-90 disabled:opacity-50 sm:order-none sm:col-span-1 sm:h-auto sm:py-2.5"
        >
          {saving
            ? "Saving..."
            : isCorrectionMode && currentStep === 7
            ? "Resubmit Application →"
            : currentStep === 8
            ? "Complete Purchase →"
            : currentStep === 7
            ? "Proceed to Payment →"
            : "Next →"}
        </button>
      </div>
    </div>
  );
}
