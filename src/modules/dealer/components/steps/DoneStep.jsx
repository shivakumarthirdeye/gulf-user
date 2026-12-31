"use client";

// src/modules/dealer/components/steps/DoneStep.jsx
import { Check } from "lucide-react";

const NEXT_STEPS = [
  {
    title: "Admin verifies your business credentials & logo",
    subtitle: "Within 24 hours",
  },
  {
    title: "Your showroom goes live on GulfInCart",
    subtitle: "After approval",
  },
  {
    title: "Start adding listings to your showroom",
    subtitle: "Immediately",
  },
  {
    title: "Track profile views & enquiries in your dashboard",
    subtitle: "Real-time",
  },
];

export default function DoneStep({ draft }) {
  const status = String(draft.status || "").toUpperCase();
  const isPendingVerification = status === "PENDING_VERIFICATION";

  return (
    <div className="flex min-h-[460px] flex-col items-center justify-center px-4 text-center sm:min-h-[550px] sm:px-6">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <Check size={42} />
      </div>

      <h2 className="mt-6 text-3xl font-bold text-slate-900">
        Business Showcase Submitted!
      </h2>

      <p className="mt-2 max-w-lg text-slate-500">
        Your business has been submitted for verification. Our team will
        review your profile within 24 hours.
      </p>

      <div className="mt-5 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
        Pending Verification — Expected approval within 24 hours
      </div>

      <div className="mt-8 w-full max-w-md rounded-2xl border border-blue-200 bg-blue-50 p-4 text-left sm:p-6">
        <h3 className="mb-4 text-center font-bold text-blue-700">
          What happens next?
        </h3>
        {NEXT_STEPS.map((step, index) => (
          <div key={step.title} className="mb-4 flex gap-3 last:mb-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {index + 1}
            </span>
            <div>
              <p className="text-sm text-slate-800">{step.title}</p>
              <p className="text-sm font-semibold text-blue-700">
                {step.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {isPendingVerification && (
        <p className="mt-4 text-xs text-emerald-600">
          Your submission is waiting for admin verification.
        </p>
      )}
    </div>
  );
}
