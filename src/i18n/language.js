import { usesUrlLanguage } from "@/utils/countryRouting";

export const SUPPORTED_LANGUAGES = ["en", "ar"];
export const LANGUAGE_COOKIE_NAME = "gic_language";
export const LANGUAGE_STORAGE_KEY = "gic_language";

export const normalizeLanguage = (language) => {
  const normalized = String(language || "en").toLowerCase().split("-")[0];

  return SUPPORTED_LANGUAGES.includes(normalized) ? normalized : "en";
};

export const isRtlLanguage = (language) => normalizeLanguage(language) === "ar";

export const getCurrentLanguage = () => {
  if (typeof window === "undefined") {
    return "en";
  }

  if (usesUrlLanguage(window.location.pathname)) {
    return new URLSearchParams(window.location.search).get("lang") === "ar" ? "ar" : "en";
  }

  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);

  if (stored) {
    return normalizeLanguage(stored);
  }

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${LANGUAGE_COOKIE_NAME}=`));

  return normalizeLanguage(cookie?.split("=")[1]);
};

export const persistLanguage = (language) => {
  const normalized = normalizeLanguage(language);

  if (typeof window === "undefined") {
    return normalized;
  }

  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  document.cookie = `${LANGUAGE_COOKIE_NAME}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
  document.documentElement.lang = normalized;
  document.documentElement.dir = isRtlLanguage(normalized) ? "rtl" : "ltr";

  return normalized;
};

export const withLanguageParam = (params = {}) => {
  const language = getCurrentLanguage();

  return language === "ar" ? { ...params, lang: "ar" } : params;
};
