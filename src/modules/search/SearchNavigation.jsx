"use client";

import { createContext, useCallback, useContext, useTransition } from "react";
import { useRouter } from "next/navigation";
import { stripCountryPrefix } from "@/utils/countryRouting";
import SearchPageSkeleton from "./SearchPageSkeleton";

const SearchNavigationContext = createContext(null);
const SearchPendingContext = createContext(false);

export function isSearchHref(href) {
  if (typeof href !== "string" || !href.startsWith("/")) return false;
  const path = stripCountryPrefix(href.split(/[?#]/, 1)[0]);
  return path === "/search" || path.startsWith("/search/");
}

export function useSearchNavigation() {
  return useContext(SearchNavigationContext);
}

export function SearchNavigationProvider({ children }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = useCallback((href, { replace = false, ...options } = {}) => {
    const current = window.location;
    const path = href.split(/[?#]/, 1)[0];
    const method = replace ? "replace" : "push";
    if (
      href === current.pathname + current.search + current.hash ||
      (replace && options.scroll === false && path === current.pathname)
    ) {
      router[method](href, options);
      return;
    }
    window.scrollTo(0, 0);
    startTransition(() => router[method](href, options));
  }, [router]);

  return (
    <SearchNavigationContext.Provider value={navigate}>
      <SearchPendingContext.Provider value={pending}>
        {children}
      </SearchPendingContext.Provider>
    </SearchNavigationContext.Provider>
  );
}

export function SearchNavigationMain({ children }) {
  const pending = useContext(SearchPendingContext);
  return (
    <main className="min-h-[calc(100vh-64px)]">
      {pending && <SearchPageSkeleton pending />}
      {children}
    </main>
  );
}
