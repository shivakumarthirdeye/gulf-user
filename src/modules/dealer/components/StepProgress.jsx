"use client";

import { Check } from "lucide-react";
import { DEALER_STEPS } from "../constants/dealerSteps";

export function ProgressBar({ percent }) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 xs:w-24 sm:h-2 sm:w-40">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <span className="text-[11px] font-semibold text-slate-600 sm:text-sm">
        {percent}%
      </span>
    </div>
  );
}

export default function StepProgress({ currentStep }) {
  const percent = Math.round(((currentStep - 1) / (DEALER_STEPS.length - 1)) * 100);

  return (
    <div className="w-full border-b border-slate-100 bg-white px-3 pb-4 pt-3 sm:px-6 sm:pb-5 sm:pt-4">
      <div className="sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-700 transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-slate-500">
            {percent}%
          </span>
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5">
          {DEALER_STEPS.map((step) => {
            const completed = step.id < currentStep;
            const active = step.id === currentStep;

            return (
              <span
                key={step.id}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? "w-6 bg-blue-700"
                    : completed
                    ? "w-2 bg-emerald-600"
                    : "w-2 bg-slate-200"
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="hidden overflow-x-auto overflow-y-visible sm:block">
        <div className="flex min-w-max items-start pr-2 sm:min-w-0 sm:pr-0">
          {DEALER_STEPS.map((step, index) => {
            const completed = step.id < currentStep;
            const active = step.id === currentStep;
            const isLastStep = index === DEALER_STEPS.length - 1;

            return (
              <div
                key={step.id}
                className="flex min-w-[72px] flex-1 items-start sm:min-w-0"
              >
                {/* STEP */}
                <div className="flex min-w-[58px] flex-col items-center sm:min-w-0">
                  {/* CIRCLE */}
                  <div
                    className={`
                    flex
                    h-6
                    w-6
                    shrink-0
                    items-center
                    justify-center
                    rounded-full
                    border
                    text-[9px]
                    font-semibold
                    transition-all

                    sm:h-9
                    sm:w-9
                    sm:border-2
                    sm:text-sm

                    ${
                      completed
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : active
                        ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-300 bg-white text-slate-500"
                    }
                  `}
                  >
                    {completed ? (
                      <Check
                        size={12}
                        className="sm:h-4 sm:w-4"
                      />
                    ) : (
                      step.id
                    )}
                  </div>

                  {/* LABEL */}
                  <span
                    className={`
                    mt-1
                    min-h-[22px]
                    w-[58px]
                    whitespace-normal
                    break-normal
                    text-center
                    text-[10px]
                    font-medium
                    leading-[11px]

                    sm:mt-2
                    sm:min-h-[32px]
                    sm:w-[78px]
                    sm:text-xs
                    sm:leading-4

                    ${
                      completed
                        ? "font-semibold text-emerald-600"
                        : active
                        ? "font-semibold text-blue-700"
                      : "text-slate-500"
                    }
                  `}
                  >
                    {step.label}
                  </span>
                </div>

                {/* CONNECTING LINE */}
                {!isLastStep && (
                  <div
                    className={`
                    mt-3
                    h-[1px]
                    min-w-[2px]
                    flex-1

                    sm:mt-[18px]
                    sm:h-[2px]

                    ${
                      completed
                        ? "bg-emerald-600"
                        : "bg-slate-200"
                    }
                  `}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
