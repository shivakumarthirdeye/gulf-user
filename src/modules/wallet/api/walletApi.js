import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { withLanguageParam } from "@/i18n/language";
import apiClient from "@/services/apiClient";

const unwrapResponse = (response) => response.data?.data;

export const getMyWalletApi = async () => {
  const response = await apiClient.get(API_ENDPOINTS.WALLET.ME);
  return unwrapResponse(response);
};

export const getMyWalletTransactionsApi = async (params = {}) => {
  const response = await apiClient.get(API_ENDPOINTS.WALLET.TRANSACTIONS, {
    params: withLanguageParam(params),
  });
  return unwrapResponse(response);
};

export const getMyWithdrawalRequestsApi = async (params = {}) => {
  const response = await apiClient.get(API_ENDPOINTS.WALLET.WITHDRAWALS, {
    params: withLanguageParam(params),
  });
  return unwrapResponse(response);
};

export const createWithdrawalRequestApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.WALLET.WITHDRAWALS, payload);
  return unwrapResponse(response);
};
