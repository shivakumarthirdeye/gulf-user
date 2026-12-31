import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { withLanguageParam } from "@/i18n/language";

// Returns the list of open positions that the admin has entered in the admin panel.
// Expected shape per position: { id, title, description }
export const getOpenPositionsApi = async () => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.CAREER.OPEN_POSITIONS, {
      params: withLanguageParam(),
    });
    return response.data.data;
  } catch (error) {
    console.error("[careerApi.js: getOpenPositionsApi]", error);
    throw error;
  }
};

// Submits a message from the Career page's "Join Our Team" form.
// This should be persisted and shown in the admin panel's messages/inbox view.
export const submitCareerMessageApi = async (payload) => {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CAREER.SUBMIT_MESSAGE, payload);
    return response.data.data;
  } catch (error) {
    console.error("[careerApi.js: submitCareerMessageApi]", error);
    throw error;
  }
};
