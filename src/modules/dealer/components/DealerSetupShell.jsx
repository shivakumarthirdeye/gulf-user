"use client";

import { X, Users } from "lucide-react";

import { DEALER_STEPS } from "../constants/dealerSteps";

import StepProgress, { ProgressBar } from "./StepProgress";
import OnboardingFooter from "./OnboardingFooter";


export default function DealerSetupShell({
  currentStep,
  saving,
  reviewFeedback,
  onClose,
  onPrevious,
  onSaveDraft,
  onNext,
  onDone,
  profileSummary,
  orderSummary,
  children,
}) {


  const stepMeta =
    DEALER_STEPS.find(
      (step) => step.id === currentStep
    );


  const percent =
    Math.round(
      ((currentStep - 1) / 8) * 100
    );


  const isDoneStep =
    currentStep === 9;

  const hasSidebar =
    !isDoneStep && (profileSummary || orderSummary);



  return (

    <div data-localized-form className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:p-4">


      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:w-[80vw] sm:max-w-[1200px] sm:rounded-2xl">


        {/* Header */}

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4">


          <div className="flex min-w-0 items-center gap-3">


            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg shadow-indigo-500/40 sm:h-11 sm:w-11 sm:rounded-2xl">

              <Users size={20}/>

            </span>


            <div className="min-w-0">

              <p className="text-sm font-bold text-slate-900">
                Dealer Page Setup
              </p>


              <p className="truncate text-xs text-slate-500">

                Step {currentStep} of 9 — {stepMeta?.label}

              </p>


            </div>


          </div>



          <div className="flex shrink-0 items-center gap-2 sm:gap-4">


            {!isDoneStep && (
              <div className="hidden sm:block">
                <ProgressBar percent={percent}/>
              </div>
            )}



            <button

              type="button"

              onClick={onClose}

              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"

              aria-label="Close"

            >

              <X size={18}/>

            </button>


          </div>


        </div>




        {!isDoneStep && (
          <StepProgress currentStep={currentStep}/>
        )}




        {/* Body */}

        <div className="flex-1 overflow-y-auto px-0">

          {reviewFeedback}

          {hasSidebar ? (
            <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="min-w-0">
                {children}
              </div>

              <div className="border-t border-slate-100 p-3 lg:border-s lg:border-t-0">
                <div className="space-y-3 lg:sticky lg:top-3">
                  {profileSummary}
                  {orderSummary}
                </div>
              </div>
            </div>
          ) : (
            children
          )}

        </div>





        <OnboardingFooter

          currentStep={currentStep}

          saving={saving}

          isCorrectionMode={Boolean(reviewFeedback)}

          onPrevious={onPrevious}

          onSaveDraft={onSaveDraft}

          onNext={onNext}

          onDone={onDone}

        />



      </div>


    </div>

  );

}
