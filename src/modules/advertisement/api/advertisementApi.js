import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";

export const getAdvertisementSubscriptionsApi = async () => {
  const response = await apiClient.get(API_ENDPOINTS.ADVERTISEMENT.SUBSCRIPTIONS, {
    params: withLanguageParam(),
  });

  return response.data.data;
};

export const getAdvertisementPromotionsApi = async () => {
  const response = await apiClient.get("/advertisement-promotions", {
    params: withLanguageParam(),
  });

  return response.data.data;
};

export const getPublicAdvertisementsApi = async (params = {}) => {
  const response = await apiClient.get("/advertisements", {
    params: withLanguageParam(params),
  });

  return response.data.data;
};

export const trackAdvertisementViewApi = async (advertisementId) => {
  if (!advertisementId) return;

  try {
    await apiClient.post(`/advertisements/${advertisementId}/view`);
  } catch (error) {
    // Silently ignore — a failed view-tracking call should never
    // break the page or surface an error to the visitor.
    console.error("[advertisementApi.js: trackAdvertisementViewApi]", error);
  }
};

export const trackAdvertisementClickApi = async (advertisementId, action) => {
  if (!advertisementId || !action) return;

  try {
    await apiClient.post(`/advertisements/${advertisementId}/click`, { action });
  } catch (error) {
    // Click tracking must never block the contact action.
    console.error("[advertisementApi.js: trackAdvertisementClickApi]", error);
  }
};

const appendIfPresent = (formData, key, value) => {
  if (value !== undefined && value !== null && value !== "") {
    formData.append(key, value);
  }
};

const buildAdvertisementFormData = (payload, { status } = {}) => {
  const formData = new FormData();

  appendIfPresent(formData, "name", payload.name);
  appendIfPresent(formData, "category", payload.category);
  appendIfPresent(formData, "packageType", payload.packageType);
  appendIfPresent(formData, "bundleCode", payload.bundleCode);
  appendIfPresent(formData, "redirectTo", payload.redirectTo);
  appendIfPresent(formData, "durationDays", payload.durationDays);
  appendIfPresent(formData, "currentStep", payload.currentStep);
  appendIfPresent(formData, "paymentMethod", payload.paymentMethod);
  appendIfPresent(formData, "useWalletBalance", payload.useWalletBalance);
  appendIfPresent(formData, "status", status);
  if (payload.bundleSlots) {
    formData.append("bundleSlots", JSON.stringify(payload.bundleSlots));
  }
  if (payload.details) {
    formData.append("details", JSON.stringify(payload.details));
  }

  ["desktop", "tablet", "mobile"].forEach((device) => {
    const creative = payload.creatives?.[device];

    if (typeof File !== "undefined" && creative instanceof File) {
      formData.append(device, creative);
    }
  });

  (payload.bundleSlots || []).forEach((slot, index) => {
    ["desktop", "tablet", "mobile"].forEach((device) => {
      const creative = slot.creatives?.[device];

      if (typeof File !== "undefined" && creative instanceof File) {
        formData.append(`bundleSlot_${index}_${device}`, creative);
      }
    });
  });

  return formData;
};

export const createAdvertisementApi = async (payload) => {
  const formData = buildAdvertisementFormData(payload, { status: "PENDING" });

  const response = await apiClient.post(API_ENDPOINTS.ADVERTISEMENT.CREATE, formData);

  return response.data.data;
};

export const saveAdvertisementDraftApi = async (payload) => {
  const formData = buildAdvertisementFormData(payload);
  const endpoint = payload._id
    ? API_ENDPOINTS.ADVERTISEMENT.UPDATE_DRAFT(payload._id)
    : API_ENDPOINTS.ADVERTISEMENT.DRAFT;
  const request = payload._id
    ? apiClient.patch(endpoint, formData)
    : apiClient.post(endpoint, formData);

  const response = await request;

  return response.data.data;
};

export const submitAdvertisementDraftApi = async (id, payload) => {
  const formData = buildAdvertisementFormData(payload, { status: "PENDING" });
  const response = await apiClient.post(
    API_ENDPOINTS.ADVERTISEMENT.SUBMIT_DRAFT(id),
    formData,
  );

  return response.data.data;
};

export const renewAdvertisementApi = async (id, payload) => {
  const formData = buildAdvertisementFormData(payload, { status: "PENDING" });
  const response = await apiClient.post(
    API_ENDPOINTS.ADVERTISEMENT.RENEW(id),
    formData,
  );

  return response.data.data;
};

export const getMyAdvertisementsApi = async (params = {}) => {
  const response = await apiClient.get(API_ENDPOINTS.ADVERTISEMENT.MY_LIST, {
    params: withLanguageParam(params),
  });

  return response.data.data;
};

export const getMyAdvertisementByIdApi = async (id) => {
  const response = await apiClient.get(API_ENDPOINTS.ADVERTISEMENT.MY_DETAIL(id), {
    params: withLanguageParam(),
  });

  return response.data.data;
};

export const endMyAdvertisementApi = async (id) => {
  const response = await apiClient.patch(API_ENDPOINTS.ADVERTISEMENT.END(id));

  return response.data.data;
};

export const verifyTapAdvertisementPaymentApi = async (tapId) => {
  const response = await apiClient.get("/payments/tap/return", {
    params: { tap_id: tapId },
  });

  return response.data.data;
};
