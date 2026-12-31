import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";

export const updatePasswordApi = async ({ currentPassword, newPassword, confirmPassword }) => {
  try {
    const response = await apiClient.patch(API_ENDPOINTS.AUTH.UPDATE_PASSWORD, {
      currentPassword,
      newPassword,
      confirmPassword,
    });

    return response.data.data;
  } catch (error) {
    console.error("[passwordApi.js: updatePasswordApi]", error);
    throw error;
  }
};