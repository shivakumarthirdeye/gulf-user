import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { withLanguageParam } from "@/i18n/language";

export const purchasePlanApi = async (planId, options = {}) => {
  try {
    const response = await apiClient.post(
      API_ENDPOINTS.USER_SUBSCRIPTION.PURCHASE,
      {
        planId,
        listingId: options.listingId || null,
        useWalletBalance: Boolean(options.useWalletBalance),
        addOnPlanIds: options.addOnPlanIds || [],
        bulkDraftListingIds: options.bulkDraftListingIds || [],
      }
    );

    return response.data.data;
  } catch (error) {
    console.error("[userSubscriptionApi.js: purchasePlanApi]", error);
    throw error;
  }
};

export const getMySubscriptionsApi = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.USER_SUBSCRIPTION.ME, {
      params: withLanguageParam(),
    });

    return response.data.data;
  } catch (error) {
    console.error("[userSubscriptionApi.js: getMySubscriptionsApi]", error);
    throw error;
  }
};

export const checkActiveSubscriptionApi = async (category) => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.USER_SUBSCRIPTION.CHECK_ACTIVE,
      { params: withLanguageParam({ category }) }
    );

    return response.data.data;
  } catch (error) {
    console.error(
      "[userSubscriptionApi.js: checkActiveSubscriptionApi]",
      error
    );
    throw error;
  }
};

export const getUsableSubscriptionsApi = async (category) => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.USER_SUBSCRIPTION.USABLE,
      { params: withLanguageParam({ category }) }
    );

    return response.data.data;
  } catch (error) {
    console.error("[userSubscriptionApi.js: getUsableSubscriptionsApi]", error);
    throw error;
  }
};

export const getFreeListingEligibilityApi = async (category = "") => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.USER_SUBSCRIPTION.FREE_LISTING_ELIGIBILITY,
      { params: category ? { category } : undefined }
    );

    return response.data.data;
  } catch (error) {
    console.error("[userSubscriptionApi.js: getFreeListingEligibilityApi]", error);
    throw error;
  }
};

export const verifyTapPaymentApi = async (tapId) => {
  const response = await apiClient.get("/payments/tap/return", {
    params: { tap_id: tapId },
  });

  return response.data.data;
};
