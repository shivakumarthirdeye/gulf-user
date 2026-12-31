export const getPaymentReturnPath = (payment, tapId, { dealerDashboardUrl, pendingPayment = null }) => {

  if (payment?.purpose === "ADVERTISEMENT") {
    const params = new URLSearchParams({
      tap_id: String(tapId || ""),
    });
    const advertisementId =
      payment?.targetId ||
      payment?.metadata?.advertisementObjectId ||
      pendingPayment?.advertisementId;

    if (advertisementId) {
      params.set("advertisementId", String(advertisementId));
      params.set("step", "done");
    }

    if (payment?.metadata?.redirectContext === "DEALER_DASHBOARD") {
      return `${dealerDashboardUrl.replace(/\/$/, "")}/advertisements?${params.toString()}`;
    }
    return `/profile/advertisements?${params.toString()}`;
  }

  if (payment?.purpose === "DEALER_SUBSCRIPTION") {
    if (payment?.metadata?.redirectContext === "DEALER_DASHBOARD") {
      return `${dealerDashboardUrl.replace(/\/$/, "")}/dashboard`;
    }

    const params = new URLSearchParams({
      step: "done",
      paymentStatus: payment?.status || "",
    });

    return `/become-a-dealer/setup?${params.toString()}`;
  }

  if (payment?.purpose === "LISTING_PLAN_PURCHASE") {
    const listingId = payment?.listingId || payment?.metadata?.listingId;

    if (listingId) {
      const params = new URLSearchParams({
        listingId: String(listingId),
        step: "10",
        paymentStatus: payment?.status || "",
      });

      if (payment?.listingPlanPurchaseId) {
        params.set("listingPlanPurchaseId", String(payment.listingPlanPurchaseId));
      }

      return `/list-a-vehicle?${params.toString()}`;
    }

    return "/profile/my-listings";
  }

  if (
    payment?.purpose === "USER_SUBSCRIPTION" &&
    payment?.metadata?.category === "BULK_LISTING" &&
    payment?.subscriptionId
  ) {
    const params = new URLSearchParams({
      subscriptionId: String(payment.subscriptionId),
      paymentStatus: payment?.status || "",
    });

    if (pendingPayment?.resumeAction) {
      params.set("resumeAction", pendingPayment.resumeAction);
    }

    return `/bulk-listing/all-listings?${params.toString()}`;
  }

  return "/pricing-plans";
};
