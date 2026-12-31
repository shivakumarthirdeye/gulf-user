import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";

const BASE_URL = "/leads";

export const createListingLeadApi = async (listingId, payload) => {
  const response = await apiClient.post(`${BASE_URL}/listings/${listingId}`, payload);
  return response.data.data;
};

export const createSellerLeadApi = async (sellerId, payload) => {
  const response = await apiClient.post(`${BASE_URL}/sellers/${sellerId}`, payload);
  return response.data.data;
};

export const getSentLeadsApi = async (params = {}) => {
  const response = await apiClient.get(`${BASE_URL}/sent`, {
    params: withLanguageParam(params),
  });
  return response.data.data;
};

export const getReceivedLeadsApi = async (params = {}) => {
  const response = await apiClient.get(`${BASE_URL}/received`, {
    params: withLanguageParam(params),
  });
  return response.data.data;
};
