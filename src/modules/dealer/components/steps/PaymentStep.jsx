"use client";

// src/modules/dealer/components/steps/PaymentStep.jsx
import { Clock3, CreditCard, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { StepHeading } from "../shared/FormFields";
import { getMyWalletApi } from "@/modules/wallet/api/walletApi";
import { getServiceCountryCurrencyByName } from "@/constants/serviceLocations";
import PlanPriceText from "@/modules/subscription/components/PlanPriceText";
import {
  planCardTitleClass,
  planLabelTextClass,
} from "@/modules/subscription/components/PlanTypography";

const formatMoney = (value) => Number(value || 0).toFixed(3);
const formatCurrency = (value, currency = "BHD") => `${currency} ${formatMoney(value)}`;

const resolveDraftCurrency = (draft, selectedAddOns) => {
  const addOnWithCurrency = selectedAddOns.find((addOn) => addOn.currency);

  return (
    draft.selectedPlan?.currency ||
    draft.plan?.currency ||
    addOnWithCurrency?.currency ||
    getServiceCountryCurrencyByName(draft.business?.country) ||
    "BHD"
  );
};

export default function PaymentStep({ draft, updateDraft, errors, plans = [] }) {
  const [wallet, setWallet] = useState(null);
  const [isWalletLoading, setIsWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");

  const selectedAddOns = Array.isArray(draft.selectedAddOns) ? draft.selectedAddOns : [];
  const selectedPlanId =
    draft.selectedPlan?.plan || draft.selectedPlan?._id || draft.plan?.id;
  const selectedPlan = plans.find(
    (plan) => String(plan?._id || "") === String(selectedPlanId || ""),
  );
  const addOnTotal = selectedAddOns.reduce((sum, addOn) => sum + Number(addOn.amount || 0), 0);
  const planBaseAmount = Number(draft.plan?.price ?? draft.selectedPlan?.amount ?? 0);
  const planTaxAmount = Number(draft.plan?.taxAmount || 0);
  const planAmount = Number(draft.plan?.total ?? draft.selectedPlan?.amount ?? planBaseAmount + planTaxAmount);
  const currency = resolveDraftCurrency(draft, selectedAddOns);
  const total = planAmount + addOnTotal;
  const taxLabel = `${draft.plan?.taxName || "VAT"} (${Number(draft.plan?.vatPercentage || 0)}%)`;
  const launchOfferEnabled = Boolean(
    draft.plan?.launchOfferEnabled ??
      draft.selectedPlan?.launchOfferEnabled ??
      selectedPlan?.launchOfferEnabled,
  );
  const launchOfferFreeMonths = Number(
    draft.plan?.launchOfferFreeMonths ??
      draft.selectedPlan?.launchOfferFreeMonths ??
      selectedPlan?.launchOfferFreeMonths ??
      0,
  );
  const launchOfferLabel =
    draft.plan?.launchOfferLabel ||
    draft.selectedPlan?.launchOfferLabel ||
    selectedPlan?.launchOfferLabel ||
    "Launch Offer";
  const hasBusinessPageLaunchOffer = launchOfferEnabled && launchOfferFreeMonths > 0;
  const launchOfferText = `${launchOfferFreeMonths} ${
    launchOfferFreeMonths === 1 ? "month" : "months"
  } included`;
  const walletBalance = Number(wallet?.balance || 0);
  const walletCanPay = !isWalletLoading && walletBalance > 0 && total > 0;
  const paymentMethod = draft.payment?.paymentMethod || "";
  const walletAmountUsed = paymentMethod === "wallet" ? Math.min(walletBalance, total) : 0;
  const onlineAmountDue = Math.max(0, total - walletAmountUsed);
  const walletShortfall = Math.max(0, total - walletBalance);

  useEffect(() => {
    let isMounted = true;

    const loadWallet = async () => {
      try {
        setIsWalletLoading(true);
        setWalletError("");

        const walletData = await getMyWalletApi();

        if (isMounted) {
          setWallet(walletData || null);
        }
      } catch (error) {
        if (isMounted) {
          setWalletError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load wallet balance",
          );
        }
      } finally {
        if (isMounted) {
          setIsWalletLoading(false);
        }
      }
    };

    loadWallet();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (paymentMethod === "bank") {
      updateDraft({
        payment: {
          paymentMethod: "card",
        },
      });
      return;
    }

    if (!isWalletLoading && paymentMethod === "wallet" && walletBalance <= 0) {
      updateDraft({
        payment: {
          paymentMethod: "card",
        },
      });
    }
  }, [isWalletLoading, paymentMethod, updateDraft, walletBalance]);

  const methods = [
    {
      id: "card",
      title: "Credit / Debit Card",
      subtitle:
        paymentMethod === "wallet" && onlineAmountDue > 0
          ? `Pay remaining ${formatCurrency(onlineAmountDue, currency)} securely online`
          : "Visa, Mastercard, Amex · Secure 3D",
      icon: CreditCard,
      disabled: false,
    },
    {
      id: "wallet",
      title: "GulfInCart Wallet",
      subtitle: isWalletLoading
        ? "Checking wallet balance..."
        : walletError
          ? walletError
          : walletCanPay
            ? walletShortfall > 0
              ? `Use ${formatCurrency(walletAmountUsed || Math.min(walletBalance, total), currency)}, pay ${formatCurrency(walletShortfall, currency)} by card`
              : `Available: ${formatCurrency(walletBalance, wallet?.currency || currency)}`
            : `Available: ${formatCurrency(walletBalance, wallet?.currency || currency)}`,
      icon: ShieldCheck,
      disabled: isWalletLoading || walletBalance <= 0 || total <= 0,
    },
    {
      id: "bank",
      title: "Bank Transfer",
      subtitle: "Manual bank payment is not enabled yet",
      icon: Clock3,
      disabled: true,
    },
  ];

  return (
    <div className="p-4 sm:p-6">
        <StepHeading
          title="Complete Your Purchase"
          description="Your business showroom goes live after payment and verification."
        />

        <div className="rounded-2xl border border-slate-200 p-5">
          <div className="flex justify-between border-b border-slate-100 pb-4">
            <span className={planCardTitleClass}>{draft.plan.name || draft.selectedPlan?.planNameSnapshot} Business Showcase</span>
            <span className="text-sm text-slate-500">Monthly billing</span>
          </div>
          <div className="mt-4 flex justify-between text-sm">
            <span className={planLabelTextClass}>Plan fee</span>
            <PlanPriceText as="span" size="xs">{formatCurrency(planBaseAmount, currency)}</PlanPriceText>
          </div>
          {planTaxAmount > 0 ? (
            <div className="mt-4 flex justify-between text-sm">
              <span className={planLabelTextClass}>{taxLabel}</span>
              <PlanPriceText as="span" size="xs">{formatCurrency(planTaxAmount, currency)}</PlanPriceText>
            </div>
          ) : null}
          {selectedAddOns.map((addOn) => (
            <div key={addOn.plan || addOn.planNameSnapshot}>
              <div className="mt-4 flex justify-between text-sm">
                <span className={planLabelTextClass}>{addOn.planNameSnapshot}</span>
                <PlanPriceText as="span" size="xs">
                  {formatCurrency(addOn.baseAmount ?? addOn.amount, addOn.currency || currency)}
                </PlanPriceText>
              </div>
              {Number(addOn.taxAmount || 0) > 0 ? (
                <div className="mt-2 flex justify-between text-sm">
                  <span className={planLabelTextClass}>
                    {addOn.taxName || "VAT"} ({Number(addOn.vatPercentage || 0)}%)
                  </span>
                  <PlanPriceText as="span" size="xs">
                    {formatCurrency(addOn.taxAmount, addOn.currency || currency)}
                  </PlanPriceText>
                </div>
              ) : null}
            </div>
          ))}
          {hasBusinessPageLaunchOffer ? (
            <div className="mt-4 flex justify-between text-sm">
              <span className={planLabelTextClass}>Business Page {launchOfferLabel}</span>
              <span className="font-bold text-emerald-600">{launchOfferText}</span>
            </div>
          ) : null}
          <div className="mt-5 flex justify-between">
            <span className={planCardTitleClass}>Total Due Today</span>
            <PlanPriceText as="span" size="lg" tone="accent">{formatCurrency(total, currency)}</PlanPriceText>
          </div>
          <p className="mt-1 text-right text-xs text-slate-400">
            {draft.plan.vatLabel || "Excl. VAT"}
          </p>
          {paymentMethod === "wallet" ? (
            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-slate-600">Wallet will be used</span>
                <span className="font-black text-blue-700">
                  - {formatCurrency(walletAmountUsed, currency)}
                </span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="font-medium text-slate-600">Pay remaining online</span>
                <span className="font-black text-slate-950">
                  {formatCurrency(onlineAmountDue, currency)}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <h3 className="mb-3 mt-7 font-bold text-slate-900">Payment Method</h3>

        <div className="space-y-3">
          {methods.map((method) => {
            const Icon = method.icon;
            const selected = paymentMethod === method.id;
            return (
              <button
                type="button"
                key={method.id}
                disabled={method.disabled}
                onClick={() => {
                  if (!method.disabled) {
                    updateDraft({
                      payment: {
                        paymentMethod: method.id,
                      },
                    });
                  }
                }}
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left ${
                  method.disabled
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                    : selected
                      ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                      : "border-slate-200 bg-white hover:border-blue-200"
                }`}
              >
                <Icon className="text-blue-600" size={22} />
                <div className="flex-1">
                  <p className="font-semibold text-slate-800">{method.title}</p>
                  <p className="text-xs text-slate-500">{method.subtitle}</p>
                </div>
                <span
                  className={`h-5 w-5 rounded-full border-4 ${
                    selected ? "border-blue-600 bg-white" : "border-slate-200"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {errors.payment && <p className="mt-3 text-sm text-red-500">{errors.payment}</p>}
    </div>
  );
}
