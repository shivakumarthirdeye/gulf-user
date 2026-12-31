import apiClient from "@/services/apiClient";

export const submitContactUsApi = async (payload) => {
  try {
    const response = await apiClient.post("/contact-us", payload);
    return response.data.data;
  } catch (error) {
    console.error("[contactUsApi.js: submitContactUsApi]", error);
    throw error;
  }
};