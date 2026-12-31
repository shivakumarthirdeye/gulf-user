import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";

const BASE_URL = "/vehicle-listings/search";
const DEALERS_BASE_URL = "/vehicle-listings/featured-dealers";

export const searchListingsApi = async (params) => {
  try {
    const response = await apiClient.get(BASE_URL, { params: withLanguageParam(params) });
    return response.data.data;
  } catch (error) {
    console.error("[searchApi.js: searchListingsApi]", error);
    throw error;
  }
};

export const searchDealersApi = async (params) => {
  try {
    const response = await apiClient.get(DEALERS_BASE_URL, { params: withLanguageParam(params) });
    return response.data.data;
  } catch (error) {
    console.error("[searchApi.js: searchDealersApi]", error);
    throw error;
  }
};
