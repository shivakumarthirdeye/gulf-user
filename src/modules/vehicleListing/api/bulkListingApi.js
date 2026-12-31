import apiClient from "@/services/apiClient";

const BASE_URL = "/vehicle-listings";

export const createBulkDraftListingApi = async (subscriptionId) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/bulk`, { subscriptionId });
    return response.data.data;
  } catch (error) {
    console.error("[bulkListingApi.js: createBulkDraftListingApi]", error);
    throw error;
  }
};

export const getBulkSessionListingsApi = async (subscriptionId) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/bulk/${subscriptionId}`);
    return response.data.data;
  } catch (error) {
    console.error("[bulkListingApi.js: getBulkSessionListingsApi]", error);
    throw error;
  }
};

export const submitBulkSessionApi = async (subscriptionId) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/bulk/${subscriptionId}/submit`);
    return response.data.data;
  } catch (error) {
    console.error("[bulkListingApi.js: submitBulkSessionApi]", error);
    throw error;
  }
};

export const toggleBumpToTopApi = async (listingId, addOnSubscriptionId, addOnPlanId = null) => {
  try {
    const payload = {};
    if (addOnSubscriptionId) payload.addOnSubscriptionId = addOnSubscriptionId;
    if (addOnPlanId) payload.addOnPlanId = addOnPlanId;

    const response = await apiClient.patch(`${BASE_URL}/${listingId}/bump-to-top`, {
      ...payload,
    });
    return response.data.data;
  } catch (error) {
    console.error("[bulkListingApi.js: toggleBumpToTopApi]", error);
    throw error;
  }
};
