"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  isRtlLanguage,
  normalizeLanguage,
  persistLanguage,
} from "@/i18n/language";
import { usePathname, useSearchParams } from "next/navigation";
import { usesUrlLanguage } from "@/utils/countryRouting";
import { getMessage } from "@/i18n/messages";
import { translateStaticText } from "@/i18n/staticTranslations";

const LanguageContext = createContext({
  language: "en",
  isRtl: false,
  setLanguage: () => {},
  st: (text) => text,
  t: (key) => key,
});

export const LanguageProvider = ({ initialLanguage = "en", children }) => {
  const [storedLanguage, setLanguageState] = useState(() => normalizeLanguage(initialLanguage));
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const language = usesUrlLanguage(pathname)
    ? (searchParams.get("lang") === "ar" ? "ar" : "en")
    : storedLanguage;

  useEffect(() => {
    persistLanguage(language);
  }, [language]);

  const setLanguage = (nextLanguage) => {
    const normalized = persistLanguage(nextLanguage);
    setLanguageState(normalized);
    window.dispatchEvent(new CustomEvent("gic-language-change", { detail: normalized }));
  };

  const value = useMemo(
    () => ({
      language,
      isRtl: isRtlLanguage(language),
      setLanguage,
      st: (text) => translateStaticText(language, text),
      t: (key) => getMessage(language, key),
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => useContext(LanguageContext);
