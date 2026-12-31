"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";

import apiClient from "@/services/apiClient";
import { DEALER_DASHBOARD_URL } from "@/config/env";
import { getPendingPaymentRedirect } from "@/modules/payment/paymentPopup";
import { getPaymentReturnPath } from "@/modules/payment/paymentReturnPath.mjs";

const PAYMENT_WINDOW_NAME = "gulfincart_secure_payment";
const PAYMENT_RETURN_EVENT = "gulfincart:tap-payment-return";
const AD_PAYMENT_RETURN_EVENT = "gulfincart:tap-ad-payment-return";
const AD_PAYMENT_BROADCAST_CHANNEL = "gulfincart-payments";
const TERMINAL_PAYMENT_STATUSES = new Set(["CAPTURED", "FAILED", "CANCELLED", "EXPIRED"]);

const wait = (ms) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

const publishPayload = ({ key, channelName, payload }) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage can be unavailable; BroadcastChannel is attempted below.
  }

  try {
    const channel = new BroadcastChannel(channelName || key);
    channel.postMessage(payload);
    channel.close();
  } catch {
    // BroadcastChannel support is optional.
  }
};

const notifyPaymentWindows = (tapId, payment = null) => {
  const genericPayload = {
    type: PAYMENT_RETURN_EVENT,
    tapId,
    payment,
    createdAt: Date.now(),
  };

  publishPayload({
    key: PAYMENT_RETURN_EVENT,
    payload: genericPayload,
  });

  const adPayload = {
    type: "GULFINCART_TAP_AD_PAYMENT_RETURN",
    tapId,
    payment,
    createdAt: Date.now(),
  };

  publishPayload({
    key: AD_PAYMENT_RETURN_EVENT,
    channelName: AD_PAYMENT_BROADCAST_CHANNEL,
    payload: adPayload,
  });
};

const getRedirectPath = (payment, tapId) => getPaymentReturnPath(payment, tapId, {
  dealerDashboardUrl: DEALER_DASHBOARD_URL,
  pendingPayment: getPendingPaymentRedirect(),
});

function TapReturnContent() {
  const searchParams = useSearchParams();
  const tapId = searchParams.get("tap_id");
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Please wait while we confirm the result of your payment. No action is needed from you.");
  const [redirectPath, setRedirectPath] = useState("/pricing-plans");

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!tapId) {
      setStatus("error");
      setMessage("Tap payment reference is missing.");
      return;
    }

    let active = true;

    const verifyPayment = async () => {
      try {
        let payment = null;

        for (let attempt = 0; attempt < 12; attempt += 1) {
          const response = await apiClient.get("/payments/tap/return", {
            params: { tap_id: tapId },
          });
          payment = response.data?.data;

          if (payment?.status === "CAPTURED") {
            break;
          }

          if (
            payment?.purpose !== "LISTING_PLAN_PURCHASE" &&
            TERMINAL_PAYMENT_STATUSES.has(payment?.status)
          ) {
            break;
          }

          // A shorter retry interval reduces post-3DS wait without changing
          // validation or the existing max retry window.
          await wait(1000);
        }

        if (!active) return;

        notifyPaymentWindows(tapId, payment);
        setRedirectPath(getRedirectPath(payment, tapId));

        if (payment?.status === "CAPTURED") {
          setStatus("success");
          setMessage("Payment confirmed successfully. Redirecting...");

          if (window.name === PAYMENT_WINDOW_NAME) {
            window.setTimeout(() => {
              window.close();
            }, 500);
          } else {
            const nextPath = getRedirectPath(payment, tapId);
            // Successful same-tab payments should resume the original flow
            // immediately instead of stopping on an extra Continue screen.
            window.setTimeout(() => {
              window.location.replace(nextPath);
            }, 250);
          }

          return;
        }

        setStatus("error");
        setMessage(payment?.failureReason || "Payment was not completed successfully.");
      } catch (error) {
        if (!active) return;

        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to verify payment right now.",
        );
      }
    };

    verifyPayment();

    return () => {
      active = false;
    };
  }, [tapId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const isSuccess = status === "success";
  const Icon = status === "loading" ? Loader2 : isSuccess ? CheckCircle2 : XCircle;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60">
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            status === "loading"
              ? "bg-blue-50 text-blue-600"
              : isSuccess
                ? "bg-emerald-50 text-emerald-600"
                : "bg-red-50 text-red-600"
          }`}
        >
          <Icon className={status === "loading" ? "animate-spin" : ""} size={32} />
        </span>
        <h1 className="mt-6 text-2xl font-black text-slate-950">
          {status === "loading"
            ? "Checking Your Payment Status"
            : isSuccess
              ? "Payment Successful"
              : "Payment Not Completed"}
        </h1>
        <p className="mt-3 text-sm font-medium leading-6 text-slate-500">
          {message}
        </p>
        {!isSuccess ? (
        <div className="mt-7 flex justify-center">
          <Link
            href={redirectPath}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-blue-600 px-6 text-sm font-bold text-white hover:bg-blue-700"
          >
            Continue
          </Link>
        </div>
        ) : null}
      </section>
    </main>
  );
}

export default function TapReturnPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="animate-spin text-blue-600" size={32} />
        </main>
      }
    >
      <TapReturnContent />
    </Suspense>
  );
}
