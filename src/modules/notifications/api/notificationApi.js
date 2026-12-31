import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";

export const registerNotificationTokenApi = async ({
  token,
  browserId,
  permission,
}) => {
  const response = await apiClient.post("/notifications/tokens", {
    token,
    browserId,
    permission,
    platform: "web",
  });

  return response.data?.data;
};

export const revokeNotificationTokenApi = async ({ token, browserId }) => {
  const response = await apiClient.delete("/notifications/tokens", {
    data: {
      token,
      browserId,
    },
  });

  return response.data?.data;
};

export const getMyNotificationsApi = async (params = {}) => {
  const response = await apiClient.get("/notifications", {
    params: withLanguageParam(params),
  });

  return response.data?.data;
};

export const markNotificationReadApi = async (notificationId) => {
  const response = await apiClient.patch(
    `/notifications/${notificationId}/read`
  );

  return response.data?.data;
};

export const markAllNotificationsReadApi = async () => {
  const response = await apiClient.patch("/notifications/read-all");

  return response.data?.data;
};
