import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { withLanguageParam } from "@/i18n/language";

export const getPlansByCategoryApi = async (category) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.SUBSCRIPTION.PLANS, {
      params: withLanguageParam({ category }),
    });

    return response.data.data;
  } catch (error) {
    console.error("[subscriptionApi.js: getPlansByCategoryApi]", error);
    throw error;
  }
};
