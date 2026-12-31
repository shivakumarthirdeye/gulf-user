import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { withLanguageParam } from "@/i18n/language";
import { getAccessToken } from "@/utils/tokenStorage";
const BASE_URL = "/catalog";

const unwrapResponse = (response) => response.data?.data;
const activeStatusParams = (params = {}) => ({ ...params, status: "ACTIVE" });
const activeFlagParams = (params = {}) => ({ ...params, isActive: true });

const pendingMenuRequests = new Map();

export const getCatalogMegaMenuApi = () => {
  const params = withLanguageParam();
  const key = JSON.stringify([params.lang, getAccessToken()]);
  const pending = pendingMenuRequests.get(key);
  if (pending) return pending;

  const request = apiClient.get(API_ENDPOINTS.CATALOG.MEGA_MENU, { params })
    .then(unwrapResponse)
    .finally(() => pendingMenuRequests.delete(key));
  pendingMenuRequests.set(key, request);
  return request;
};



export const getCategoryOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/categories/options`, {
      params: withLanguageParam(activeStatusParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getCategoryOptionsApi]", error);
    throw error;
  }
};

export const getBrandOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/brands/options`, {
      params: withLanguageParam(activeStatusParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getBrandOptionsApi]", error);
    throw error;
  }
};

export const getCatalogModelOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/models/options`, {
      params: withLanguageParam(activeStatusParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getCatalogModelOptionsApi]", error);
    throw error;
  }
};

export const getVariantOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/variants/options`, {
      params: withLanguageParam(activeStatusParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getVariantOptionsApi]", error);
    throw error;
  }
};

export const getFacetOptionOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/facet-options/options`, {
      params: withLanguageParam(activeStatusParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getFacetOptionOptionsApi]", error);
    throw error;
  }
};

export const getListingAttributeOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/listing-attributes/options`, {
      params: withLanguageParam(activeFlagParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getListingAttributeOptionsApi]", error);
    throw error;
  }
};

export const getDealerProfileMasterOptionsApi = async (params) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/dealer-profile-masters/options`, {
      params: withLanguageParam(activeFlagParams(params)),
    });
    return response.data.data;
  } catch (error) {
    console.error("[catalogApi.js: getDealerProfileMasterOptionsApi]", error);
    throw error;
  }
};
