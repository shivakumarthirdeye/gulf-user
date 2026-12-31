import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import apiClient, { refreshClient } from "@/services/apiClient";
import { removeAccessToken, setAccessToken } from "@/utils/tokenStorage";

const readAuthPayload = (response) => response.data?.data || response.data || {};

export const loginUserApi = async (credentials) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
  const payload = readAuthPayload(response);
  const accessToken = payload.accessToken;

  if (!accessToken) {
    throw new Error("Access token not received");
  }

  setAccessToken(accessToken);

  return {
    user: payload.user,
    accessToken,
    message: response.data?.message,
  };
};

export const registerUserApi = async (formData) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTER, formData);
  const payload = readAuthPayload(response);

  removeAccessToken();

  return {
    ...payload,
    message: response.data?.message,
  };
};

export const getCurrentUserApi = async () => {
  const response = await apiClient.get(API_ENDPOINTS.AUTH.ME);

  return readAuthPayload(response).user || readAuthPayload(response);
};

export const updateCurrentUserApi = async (formData) => {
  const response = await apiClient.patch(API_ENDPOINTS.AUTH.ME, formData);
  const payload = readAuthPayload(response);

  return payload.user || payload;
};

export const refreshTokenApi = async () => {
  const response = await refreshClient.post(API_ENDPOINTS.AUTH.REFRESH_TOKEN, null, {
    params: { bootstrap: "1" },
  });
  if (response.status === 204) return null;
  const payload = readAuthPayload(response);

  if (!payload.accessToken) {
    throw new Error("Access token not received");
  }

  setAccessToken(payload.accessToken);

  return payload.accessToken;
};

export const logoutUserApi = async () => {
  try {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  } finally {
    removeAccessToken();
  }
};

export const forgotPasswordApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);

  return readAuthPayload(response);
};

export const verifyPasswordOtpApi = async (payload) => {
  const response = await apiClient.post(
    API_ENDPOINTS.AUTH.VERIFY_PASSWORD_OTP,
    payload
  );

  return readAuthPayload(response);
};

export const resetPasswordApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);

  return readAuthPayload(response);
};

export const sendEmailVerificationApi = async (payload) => {
  const response = await apiClient.post(
    API_ENDPOINTS.AUTH.SEND_EMAIL_VERIFICATION,
    payload
  );

  return readAuthPayload(response);
};

export const verifyEmailApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.VERIFY_EMAIL, payload);

  return readAuthPayload(response);
};

export const sendPhoneOtpApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.SEND_PHONE_OTP, payload);

  return readAuthPayload(response);
};

export const verifyPhoneOtpApi = async (payload) => {
  const response = await apiClient.post(
    API_ENDPOINTS.AUTH.VERIFY_PHONE_OTP,
    payload
  );

  return readAuthPayload(response);
};

export const updateCurrentUserLocationApi = async (payload) => {
  const response = await apiClient.patch(
    API_ENDPOINTS.AUTH.CURRENT_LOCATION,
    payload,
  );
  const data = readAuthPayload(response);

  return data.user || data;
};

export const getAccountDeletionPreviewApi = async () => {
  const response = await apiClient.get(API_ENDPOINTS.AUTH.DELETE_PREVIEW);
  const payload = readAuthPayload(response);

  return payload.preview || payload;
};

export const deleteAccountApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.DELETE_ACCOUNT, payload);

  return readAuthPayload(response);
};

export const resendRegistrationOtpApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTRATION_RESEND_OTP, payload);
  return readAuthPayload(response);
};
export const completeRegistrationApi = async (payload) => {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTRATION_VERIFY_OTP, payload);
  return readAuthPayload(response);
};
