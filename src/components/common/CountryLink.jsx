"use client";

import Link from "next/link";
import { useLocation } from "@/context/LocationContext";
import { useLanguage } from "@/context/LanguageContext";
import { countryHref } from "@/utils/countryRouting";
import { isSearchHref, useSearchNavigation } from "@/modules/search/SearchNavigation";

export default function CountryLink({ href, replace, scroll, onNavigate, ...props }) {
  const { selectedCountry } = useLocation();
  const { language } = useLanguage();
  const navigateSearch = useSearchNavigation();
  const target = countryHref(href, selectedCountry?.iso2, language);
  const handleNavigate = navigateSearch && isSearchHref(target)
    ? (event) => {
        event.preventDefault();
        navigateSearch(target, { replace, scroll });
      }
    : undefined;
  return <Link href={target} replace={replace} scroll={scroll} onNavigate={onNavigate || handleNavigate} {...props} />;
}
