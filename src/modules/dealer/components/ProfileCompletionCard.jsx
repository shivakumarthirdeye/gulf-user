"use client";

// src/modules/dealer/components/ProfileCompletionCard.jsx
import { CheckCircle2 } from "lucide-react";

export default function ProfileCompletionCard({ draft }) {
  const isApproved = String(draft?.status || "").toUpperCase() === "APPROVED";

  return (
    <aside className="hidden rounded-2xl bg-slate-50 p-4 lg:block">
      <h3 className="font-bold text-slate-800">Profile Completion</h3>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="h-20 bg-slate-100" />
        <div className="p-4">
          <p className="font-semibold text-slate-800">
            {draft.business.name || "Your Business Name"}
          </p>
          <p className="mt-1 text-xs text-slate-500">{draft.business.category}</p>
          {isApproved ? (
            <p className="mt-3 flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 size={13} />
              GulfInCart Verified
            </p>
          ) : (
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Verification after admin approval
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
