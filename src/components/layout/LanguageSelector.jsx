"use client";

import { Languages } from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";
import { usesUrlLanguage } from "@/utils/countryRouting";

const LanguageSelector = ({ compact = false }) => {
  const { language, setLanguage, t } = useLanguage();
  const handleChange = (event) => {
    setLanguage(event.target.value);
    if (usesUrlLanguage(window.location.pathname)) {
      const url = new URL(window.location.href);
      if (event.target.value === "ar") url.searchParams.set("lang", "ar");
      else url.searchParams.delete("lang");
      window.location.assign(`${url.pathname}${url.search}`);
      return;
    }
    window.location.reload();
  };

  return (
    <label className="inline-flex max-w-[112px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 shadow-sm xl:max-w-none xl:gap-2 xl:px-2.5">
      {!compact ? <Languages size={14} strokeWidth={2} className="text-slate-500" /> : null}
      <span className="sr-only">{t("languages")}</span>
      <select
        value={language}
        onChange={handleChange}
        className="min-w-0 bg-transparent text-xs font-bold text-slate-700 outline-none"
        aria-label={t("languages")}
      >
        <option value="en">{t("languageEnglish")}</option>
        <option value="ar">{t("languageArabic")}</option>
      </select>
    </label>
  );
};

export default LanguageSelector;
