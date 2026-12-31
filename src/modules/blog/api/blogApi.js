import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";

const toList = (data) => {
  if (Array.isArray(data)) return data;
  return data?.items ?? data?.blogs ?? [];
};

// Returns published blogs in the requested language.
export const getPublicBlogsApi = async (params = {}) => {
  try {
    const response = await apiClient.get(API_ENDPOINTS.BLOG.LIST, {
      params,
    });

    return toList(response.data.data);
  } catch (error) {
    console.error("[blogApi.js: getPublicBlogsApi]", error);
    throw error;
  }
};

// Returns one published blog in the requested language.
export const getPublicBlogBySlugApi = async (slug, params = {}) => {
  try {
    const response = await apiClient.get(
      API_ENDPOINTS.BLOG.DETAIL(slug),
      { params }
    );

    return response.data.data;
  } catch (error) {
    console.error("[blogApi.js: getPublicBlogBySlugApi]", error);
    throw error;
  }
};