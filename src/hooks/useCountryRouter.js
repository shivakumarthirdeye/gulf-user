"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLocation } from "@/context/LocationContext";
import { useLanguage } from "@/context/LanguageContext";
import { countryHref } from "@/utils/countryRouting";
import { isSearchHref, useSearchNavigation } from "@/modules/search/SearchNavigation";

export function useCountryRouter() {
  const router = useRouter();
  const { selectedCountry } = useLocation();
  const { language } = useLanguage();
  const navigateSearch = useSearchNavigation();
  const code = selectedCountry?.iso2;
  return useMemo(() => {
    const navigate = (method, href, options) => {
      const target = countryHref(href, code, language);
      if (navigateSearch && isSearchHref(target)) {
        navigateSearch(target, { ...options, replace: method === "replace" });
        return;
      }
      router[method](target, options);
    };
    return {
      ...router,
      push: (href, options) => navigate("push", href, options),
      replace: (href, options) => navigate("replace", href, options),
    };
  }, [router, code, language, navigateSearch]);
}
