"use client";

import {
  ArrowRight,
  Bell,
  ChevronDown,
  CreditCard,
  HelpCircle,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { ROUTES } from "@/constants/routes";
import { useToast } from "@/context/ToastContext";
import {
  createWithdrawalRequestApi,
  getMyWalletApi,
  getMyWithdrawalRequestsApi,
} from "@/modules/wallet/api/walletApi";

const formatCurrency = (value, currency = "BHD") =>
  `${currency} ${(Number(value) || 0).toFixed(3)}`;

const faqItems = [
  {
    "question": "What happens if my listing is rejected?",
    "answer": "If a paid listing is rejected, the eligible amount will be credited to your GulfInCart Wallet in accordance with our Refund & Cancellation Policy."
  },
  {
    "question": "Can I withdraw my Wallet balance?",
    "answer": "Eligible refundable Wallet balances may be withdrawn through Tap to the original payment methods, subject to applicable processing charges."
  }
];

const initialWithdrawalForm = {
  amount: "",
  note: "",
};
const WITHDRAWAL_NOTE_LIMIT = 500;

const getWalletTotals = (wallet) => ({
  received: Number(wallet?.totalCredited || 0),
  used: Number(wallet?.totalDebited || 0),
  hold: Number(wallet?.holdBalance || 0),
});

const WithdrawalModal = ({ balance, currency, isOpen, onClose, onSubmit }) => {
  const [form, setForm] = useState(initialWithdrawalForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setForm(initialWithdrawalForm);
        setError("");
      });
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const amount = Number(form.amount || 0);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid withdrawal amount.");
      return;
    }

    if (amount > balance) {
      setError("Withdrawal amount cannot exceed available wallet balance.");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        amount,
        note: form.note.trim(),
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 px-3 py-4 sm:px-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-4 py-5 sm:px-6">
          <h2 className="text-xl font-black text-slate-950">Withdraw Amount</h2>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Withdrawable balance: {formatCurrency(balance, currency)}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-4 py-5 sm:px-6">
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
              {error}
            </div>
          ) : null}

          <label className="block">
            <span className="text-sm font-bold text-slate-700">Amount</span>
            <input
              type="number"
              min="0"
              step="0.001"
              value={form.amount}
              onChange={(event) => updateField("amount", event.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-sm font-semibold outline-none focus:border-blue-500"
              placeholder="0.000"
            />
          </label>

          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold leading-6 text-blue-700">
            Refunds will go back to the original card or payment method through Tap.
            A single withdrawal may be split across multiple original payments.
          </div>

          <label className="block">
            <span className="text-sm font-bold text-slate-700">Note</span>
            <textarea
              value={form.note}
              onChange={(event) => updateField("note", event.target.value.slice(0, WITHDRAWAL_NOTE_LIMIT))}
              maxLength={WITHDRAWAL_NOTE_LIMIT}
              rows={3}
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
              placeholder="Optional note for admin"
            />
            <div className={`mt-1 text-right text-xs font-medium ${
              form.note.length >= WITHDRAWAL_NOTE_LIMIT ? "text-red-600" : "text-slate-400"
            }`}>
              {form.note.length}/{WITHDRAWAL_NOTE_LIMIT} characters
            </div>
          </label>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-600"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white disabled:opacity-60"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const WalletPageContent = () => {
  const { showToast } = useToast();
  const [wallet, setWallet] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const loadWallet = async () => {
    setErrorMessage("");

    try {
      const [walletData, withdrawalData] = await Promise.allSettled([
        getMyWalletApi(),
        getMyWithdrawalRequestsApi({ limit: 5 }),
      ]);

      if (walletData.status === "rejected") {
        throw walletData.reason;
      }

      setWallet(walletData.value);
      setWithdrawals(
        withdrawalData.status === "fulfilled" ? withdrawalData.value?.items || [] : [],
      );

    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || error.message || "Unable to load wallet",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadWallet);
  }, []);

  const totals = useMemo(() => getWalletTotals(wallet), [wallet]);
  const balance = Number(wallet?.balance || 0);
  const withdrawableBalance = Number(wallet?.withdrawableBalance ?? balance);
  const walletCurrency = wallet?.currency || "BHD";

  const handleWithdrawalSubmit = async (payload) => {
    try {
      await createWithdrawalRequestApi(payload);
      showToast("Withdrawal request submitted", "success");
      setIsLoading(true);
      await loadWallet();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Unable to submit withdrawal request",
        "error",
      );
      throw error;
    }
  };

  return (
    <>
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl font-semibold text-slate-950">My Wallet</h1>
            <p className="mt-1 text-base font-medium text-slate-500">
              View your wallet
            </p>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center font-semibold text-slate-400">
              Loading wallet...
            </div>
          ) : errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-600">
              {errorMessage}
            </div>
          ) : (
            <div className="space-y-7">
              <section className="overflow-hidden rounded-[22px] bg-gradient-to-r from-slate-950 via-blue-950 to-blue-600 px-4 py-6 text-white shadow-lg sm:px-7 sm:py-7">
                <div className="grid gap-8 md:grid-cols-[1fr_260px]">
                  <div>
                    <p className="flex flex-wrap items-center gap-3 text-sm font-black uppercase tracking-[0.16em] text-blue-200 sm:tracking-[0.22em]">
                      <Wallet size={19} />
                      Wallet Balance
                    </p>
                    <p className="mt-5 break-words text-4xl font-black tracking-tight sm:text-6xl">
                      {formatCurrency(balance, walletCurrency)}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-2 text-sm font-bold text-emerald-300">
                      <ShieldCheck size={16} />
                      Available Credits
                    </span>
                    <p className="mt-3 text-sm font-bold text-blue-100">
                      Withdrawable through Tap: {formatCurrency(withdrawableBalance, walletCurrency)}
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                      <button
                        type="button"
                        onClick={() => setIsWithdrawOpen(true)}
                        disabled={withdrawableBalance <= 0}
                        className="inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-white px-6 text-sm font-black text-blue-600 disabled:opacity-50"
                      >
                        <CreditCard size={18} />
                        Withdraw Amount
                      </button>
                      <Link
                        href={ROUTES.MY_WALLET_TRANSACTIONS}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 text-sm font-black text-white"
                      >
                        Transactions
                        <ArrowRight size={17} />
                      </Link>
                    </div>
                  </div>
                  <div className="space-y-6 md:border-l md:border-white/10 md:pl-8">
                    <div>
                      <p className="text-sm font-bold text-blue-200">Total Received</p>
                      <p className="mt-2 text-2xl font-black text-emerald-300">
                        +{formatCurrency(totals.received, walletCurrency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-blue-200">Total Used</p>
                      <p className="mt-2 text-2xl font-black text-red-300">
                        -{formatCurrency(totals.used, walletCurrency)}
                      </p>
                    </div>
                    <div className="border-t border-white/10 pt-5">
                      <p className="text-sm font-bold text-blue-200">On Hold</p>
                      <p className="mt-2 text-xl font-black">{formatCurrency(totals.hold, walletCurrency)}</p>
                    </div>
                  </div>
                </div>
              </section>

              {withdrawals.length ? (
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-black text-slate-950">Recent Withdrawal Requests</h2>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {withdrawals.map((request) => (
                      <div key={request._id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="break-words font-black text-slate-950">
                            {formatCurrency(request.amount, request.currency || walletCurrency)}
                          </p>
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                            {request.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-medium text-slate-500">
                          Completed: {formatCurrency(request.completedAmount || 0, request.currency || walletCurrency)}
                          {Number(request.returnedAmount || 0) > 0
                            ? `, Returned: ${formatCurrency(request.returnedAmount, request.currency || walletCurrency)}`
                            : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-4 py-5 sm:px-6">
                  <h2 className="text-xl font-black text-slate-950">
                    Frequently Asked Questions
                  </h2>
                  <p className="mt-1 text-sm font-medium text-slate-400">
                    Everything you need to know about your wallet
                  </p>
                </div>
                <div>
                  {faqItems.map((item, index) => (
                    <div key={item.question} className="border-b border-slate-100 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                        className="flex w-full items-center justify-between gap-4 px-4 py-5 text-left sm:px-6"
                      >
                        <span className="min-w-0 font-black text-slate-950">{item.question}</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                          <ChevronDown
                            size={18}
                            className={openFaq === index ? "rotate-180" : ""}
                          />
                        </span>
                      </button>
                      {openFaq === index ? (
                        <p className="px-4 pb-5 text-sm font-medium leading-6 text-slate-500 sm:px-6">
                          {item.answer}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-3 bg-slate-50 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <p className="text-sm font-medium text-slate-500">
                    Still have questions about your wallet?
                  </p>
                  <button
                    type="button"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white"
                  >
                    <HelpCircle size={17} />
                    Contact Support
                  </button>
                </div>
              </section>
            </div>
          )}
      <WithdrawalModal
        balance={withdrawableBalance}
        currency={walletCurrency}
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        onSubmit={handleWithdrawalSubmit}
      />
    </>
  );
};

export default function MyWalletPage() {
  return <WalletPageContent />;
}
