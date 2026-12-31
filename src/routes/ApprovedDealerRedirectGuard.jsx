"use client";

import { useEffect, useState } from "react";

import { DEALER_DASHBOARD_URL } from "@/config/env";
import dealerApi from "@/modules/dealer/api/dealerApi";
import { getUsableSubscriptionsApi } from "@/modules/subscription/api/userSubscriptionApi";
import { getPrimaryBulkListingBalance } from "@/modules/vehicleListing/utils/bulkListingBalance";

const isApprovedDealerStatus = (status) =>
  ["APPROVED", "ACTIVE"].includes(String(status || "").toUpperCase());

const getDealerBusinessSubscriptionId = (status) => {
  const ref = status?.dealer?.business?.businessSubscriptionRef;

  if (!ref) return "";

  return typeof ref === "string" ? ref : ref._id || "";
};

const isPastDate = (value) => {
  if (!value) return false;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date <= new Date();
};

const isDealerSubscriptionExpired = (status) => {
  const subscription =
    status?.dealer?.subscription ||
    status?.dealer?.business?.businessSubscriptionRef ||
    {};

  return (
    String(subscription.status || "").toUpperCase() === "EXPIRED" ||
    isPastDate(subscription.endDate || subscription.expiresAt)
  );
};

const hasAvailableDealerListingBalance = async () => {
  const subscriptions = await getUsableSubscriptionsApi("BULK_LISTING");
  return Boolean(getPrimaryBulkListingBalance(subscriptions));
};

const buildDealerUrl = (path = "/dashboard", status = null) => {
  const baseUrl = String(DEALER_DASHBOARD_URL || "").replace(/\/$/, "");
  const nextPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${baseUrl}${nextPath}`);

  if (nextPath === "/listings/add-vehicle") {
    const subscriptionId = getDealerBusinessSubscriptionId(status);

    if (subscriptionId) {
      url.searchParams.set("subscriptionId", subscriptionId);
    }
  }

  return url.toString();
};

export default function ApprovedDealerRedirectGuard({
  children,
  allowBundleAdvertisementEdit = false,
  allowDealerIndividualFallback = false,
  allowExpiredDealerAccess = false,
  dealerPath = "/dashboard",
}) {
  const [isChecking, setIsChecking] = useState(true);
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    let isActive = true;

    const checkDealerAccess = async () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const isDealerIndividualFallback =
          allowDealerIndividualFallback &&
          searchParams.get("dealerIndividualFallback") === "1";
        const isBundleAdvertisementEdit =
          allowBundleAdvertisementEdit &&
          dealerPath === "/advertisements" &&
          Boolean(searchParams.get("edit")) &&
          searchParams.get("bundleSlot") === "1";

        if (isBundleAdvertisementEdit) {
          if (isActive) {
            setCanRender(true);
          }
          return;
        }

        const status = await dealerApi.getStatus();
        const hasApprovedDealerProfile =
          Boolean(status?.dealer) && isApprovedDealerStatus(status?.status);

        if (hasApprovedDealerProfile) {
          const subscriptionExpired = isDealerSubscriptionExpired(status);

          if (allowExpiredDealerAccess && subscriptionExpired) {
            if (isActive) {
              setCanRender(true);
            }
            return;
          }

          if (allowDealerIndividualFallback) {
            const hasBalance = subscriptionExpired
              ? false
              : await hasAvailableDealerListingBalance().catch(() => true);
            const shouldUseIndividualFlow =
              subscriptionExpired || !hasBalance || isDealerIndividualFallback;

            if (shouldUseIndividualFlow && (subscriptionExpired || !hasBalance)) {
              if (isActive) {
                setCanRender(true);
              }
              return;
            }
          }

          window.location.replace(buildDealerUrl(dealerPath, status));
          return;
        }

        if (isActive) {
          setCanRender(true);
        }
      } catch {
        if (isActive) {
          setCanRender(true);
        }
      } finally {
        if (isActive) {
          setIsChecking(false);
        }
      }
    };

    checkDealerAccess();

    return () => {
      isActive = false;
    };
  }, [
    allowBundleAdvertisementEdit,
    allowDealerIndividualFallback,
    allowExpiredDealerAccess,
    dealerPath,
  ]);

  if (isChecking || !canRender) {
    return null;
  }

  return children;
}
