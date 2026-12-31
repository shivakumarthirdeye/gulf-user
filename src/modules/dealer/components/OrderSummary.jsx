"use client";

// src/modules/dealer/components/OrderSummary.jsx
import { ReviewRow } from "./shared/FormFields";
import { getServiceCountryCurrencyByName } from "@/constants/serviceLocations";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import { planCardTitleClass } from "@/modules/subscription/components/PlanTypography";

const formatMoney = (value) => Number(value || 0).toFixed(3);
const formatCurrency = (value, currency = "BHD") => `${currency} ${formatMoney(value)}`;

const resolveDraftCurrency = (draft, plan, selectedAddOns) => {
  const addOnWithCurrency = selectedAddOns.find((addOn) => addOn.currency);

  return (
    draft.selectedPlan?.currency ||
    plan.currency ||
    addOnWithCurrency?.currency ||
    getServiceCountryCurrencyByName(draft.business?.country) ||
    "BHD"
  );
};

export default function OrderSummary({ draft }) {
  // Defensive fallback: right after the wizard reopens, PlanStep's
  // reconciliation effect rebuilds draft.plan from the persisted
  // selectedPlan snapshot, but there's a render or two before that
  // finishes — read through `plan` here instead of `draft.plan` directly
  // so this never throws on an undefined plan object in the meantime.
  const plan = draft.plan || {};
  const selectedAddOns = Array.isArray(draft.selectedAddOns) ? draft.selectedAddOns : [];
  const addOnTotal = selectedAddOns.reduce((sum, addOn) => sum + Number(addOn.amount || 0), 0);
  const planTaxAmount = Number(plan.taxAmount || 0);
  const total = Number(plan.total ?? Number(plan.price || 0) + planTaxAmount) + addOnTotal;
  const currency = resolveDraftCurrency(draft, plan, selectedAddOns);
  const taxLabel = `${plan.taxName || "VAT"} (${Number(plan.vatPercentage || 0)}%)`;

  // NOTE: BrandingStep.jsx (and the rest of the wizard) reads the
  // business name as `draft.business.name`, not `businessName` — using
  // the wrong key here silently rendered the "Your Showroom" fallback
  // even when the business step had already been filled in.
  const businessName = draft.business?.name || "Your Showroom";

  return (
    <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h3 className={`mb-5 ${planCardTitleClass}`}>Order Summary</h3>

      <div className="rounded-xl bg-white p-4">
        <p className="text-xs uppercase text-slate-400">Business</p>
        <p className="mt-1 font-bold text-slate-800">{businessName}</p>
      </div>

      <div className="mt-5 space-y-3 text-sm">
        <ReviewRow label="Plan" value={plan.name || "—"} />
        <ReviewRow label="Billing" value={plan.billing || "—"} />
        <ReviewRow label="Price" value={`${formatCurrency(plan.price, currency)}/mo`} />
        {planTaxAmount > 0 ? (
          <ReviewRow label={taxLabel} value={formatCurrency(planTaxAmount, currency)} />
        ) : null}
        {selectedAddOns.map((addOn) => (
          <div key={addOn.plan || addOn.planNameSnapshot} className="space-y-2">
            <ReviewRow
              label={addOn.planNameSnapshot || "Add-on"}
              value={formatCurrency(addOn.baseAmount ?? addOn.amount, addOn.currency || currency)}
            />
            {Number(addOn.taxAmount || 0) > 0 ? (
              <ReviewRow
                label={`${addOn.taxName || "VAT"} (${Number(addOn.vatPercentage || 0)}%)`}
                value={formatCurrency(addOn.taxAmount, addOn.currency || currency)}
              />
            ) : null}
          </div>
        ))}
        <ReviewRow label="Tax Status" value={plan.vatLabel || "Excl. VAT"} />
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
        <span className={planCardTitleClass}>Total / Month</span>
        <PlanPriceText as="span" size="md" tone="accent">
          {formatCurrency(total, currency)}
        </PlanPriceText>
      </div>
    </aside>
  );
}
