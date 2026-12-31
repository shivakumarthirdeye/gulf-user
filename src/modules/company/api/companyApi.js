import apiClient from "@/services/apiClient";

export const getCompanyProfileApi = async () => {
  const response = await apiClient.get("/auth/company-profile");

  return response.data.data;
};
