import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";

const BASE_URL = "/saved-vehicles";

export const getSavedVehiclesApi = async (params) => {
  const response = await apiClient.get(BASE_URL, { params: withLanguageParam(params) });
  return response.data.data;
};

export const getSavedVehicleStatusApi = async (listingId) => {
  const response = await apiClient.get(`${BASE_URL}/status/${listingId}`);
  return response.data.data;
};

export const getSavedVehicleStatusesApi = async (listingIds) => {
  const response = await apiClient.post(`${BASE_URL}/status`, { listingIds });
  return response.data.data;
};

export const saveVehicleApi = async (listingId) => {
  const response = await apiClient.post(`${BASE_URL}/${listingId}`);
  return response.data.data;
};

export const removeSavedVehicleApi = async (listingId) => {
  const response = await apiClient.delete(`${BASE_URL}/${listingId}`);
  return response.data.data;
};
