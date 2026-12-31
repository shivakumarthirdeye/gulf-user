import { API_BASE_URL } from "@/config/env";

const API_BASE = API_BASE_URL.replace(/\/+$/, "");

// Fetch a published blog using the selected website language.
export const getPublicBlogServer = async (slug, language = "en") => {
  try {
    const normalizedLanguage = String(language || "en")
      .toLowerCase()
      .split("-")[0]
      .trim();

    const selectedLanguage = ["en", "ar"].includes(normalizedLanguage)
      ? normalizedLanguage
      : "en";

    const params = new URLSearchParams({
      lang: selectedLanguage,
    });

    const response = await fetch(
      `${API_BASE}/blogs/${encodeURIComponent(slug)}?${params.toString()}`,
      {
        // Avoid serving cached English metadata while testing Arabic.
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `Blog request failed with status ${response.status}`
      );
    }

    const body = await response.json();

    return body?.data ?? null;
  } catch (error) {
    console.error("[blogApi.server.js: getPublicBlogServer]", error);
    return null;
  }
};
