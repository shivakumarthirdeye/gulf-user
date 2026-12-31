"use client";

import { useCountryRouter } from "@/hooks/useCountryRouter";

import { Check, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";


import { getCatalogMegaMenuApi } from "@/modules/catalog/api/catalogApi";
import SearchSuggestions from "@/modules/search/SearchSuggestions";
import {
  defaultSearchCategory,
  buildCategorySearchHref,
  getCanonicalCategoryLabel,
  inferSearchCategoryFromText,
  resolveSearchCategoryKey,
  searchCategories,
  sortCategoriesByCanonicalOrder,
} from "@/modules/search/search.config";
import { FaCaretDown } from "react-icons/fa";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";

const getCategoryLabel = (category) =>
  category.label === "Vehicles" ? "Cars" : category.label;

const fallbackCategoryOptions = [
  ...sortCategoriesByCanonicalOrder(
    Object.entries(searchCategories).map(([value, category]) => ({
      key: value,
      value,
      label: getCategoryLabel(category),
      categoryId: "",
    })),
  ).map(({ key, ...option }) => option),
];

const normalizeCategoryOptions = (options = []) =>
  sortCategoriesByCanonicalOrder(options).map((option) => ({
    ...option,
    label: getCanonicalCategoryLabel(option.value, option.label),
  }));

const mapCatalogGroupsToOptions = (groups = []) => {
  const seen = new Set();
  const options = [];

  groups.forEach((group) => {
    const value = resolveSearchCategoryKey(group.key || group.label);

    if (!value || seen.has(value)) return;

    seen.add(value);
    options.push({
      key: value,
      value,
      label: getCanonicalCategoryLabel(
        value,
        group.label || getCategoryLabel(searchCategories[value]),
      ),
      categoryId: group.categoryId || "",
    });
  });

  return options.length
    ? normalizeCategoryOptions(options)
    : fallbackCategoryOptions;
};

const buildSearchHref = ({ categoryId, categoryKey, query }) => {
  if (!categoryKey) return "/search";

  return buildCategorySearchHref(categoryKey, {
    ...(categoryId ? { categoryId } : {}),
    ...(query ? { q: query } : {}),
  });
};

const getCategoryOnlySearch = (query = "") => {
  const trimmedQuery = query.trim();

  if (!trimmedQuery) return null;

  return resolveSearchCategoryKey(trimmedQuery);
};

const HomeSearchForm = () => {
  const router = useCountryRouter();
  const searchInputRef = useRef(null);
  const categoryDropdownRef = useRef(null);
  const validationTimerRef = useRef(null);
  const { language, st } = useLanguage();
  const { showToast } = useToast();

  const [query, setQuery] = useState("");
  const [validationMessage, setValidationMessage] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categoryOptions, setCategoryOptions] = useState(
    fallbackCategoryOptions,
  );
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadCategories = async () => {
      try {
        const data = await getCatalogMegaMenuApi();
        const nextOptions = mapCatalogGroupsToOptions(data?.groups);

        if (isActive) {
          setCategoryOptions(nextOptions);
        }
      } catch {
        if (isActive) {
          setCategoryOptions(fallbackCategoryOptions);
        }
      }
    };

    loadCategories();

    return () => {
      isActive = false;
    };
  }, [language]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target)
      ) {
        setIsCategoryOpen(false);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === "Escape") {
        setIsCategoryOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  useEffect(
    () => () => {
      if (validationTimerRef.current) {
        clearTimeout(validationTimerRef.current);
      }
    },
    [],
  );

  const selectedOption = useMemo(
    () => categoryOptions.find((option) => option.value === selectedCategory),
    [categoryOptions, selectedCategory],
  );
  const selectedCategoryLabel =
    selectedCategory === "all"
      ? st("Categories")
      : st(selectedOption?.label || "Categories");

  const handleCategorySelect = (option) => {
    setSelectedCategory(option.value);
    setIsCategoryOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery && selectedCategory === "all") {
      const message = st("Please enter something to search");

      showToast(message, "error");
      setValidationMessage(message);
      searchInputRef.current?.focus();

      if (validationTimerRef.current) {
        clearTimeout(validationTimerRef.current);
      }

      validationTimerRef.current = setTimeout(() => {
        setValidationMessage("");
      }, 3000);

      return;
    }

    const exactCategory = getCategoryOnlySearch(trimmedQuery);
    const inferredCategory = inferSearchCategoryFromText(trimmedQuery);

    const categoryKey =
      selectedCategory === "all"
        ? exactCategory ||
          inferredCategory ||
          (trimmedQuery ? defaultSearchCategory : "")
        : selectedCategory;
    const searchQuery = exactCategory ? "" : trimmedQuery;

    router.push(
      buildSearchHref({
        categoryKey,
        categoryId:
          selectedOption?.value === categoryKey
            ? selectedOption.categoryId
            : "",
        query: searchQuery,
      }),
    );
  };

  const handleSuggestionSelect = (suggestion) => {
    const nextQuery = suggestion.value || "";
    const nextCategory = suggestion.category || selectedCategory;

    setQuery(nextQuery);

    if (suggestion.category) {
      setSelectedCategory(suggestion.category);
    }

    const option =
      categoryOptions.find((item) => item.value === nextCategory) ||
      selectedOption;

    router.push(
      buildSearchHref({
        categoryKey:
          nextCategory === "all" ? defaultSearchCategory : nextCategory,
        categoryId: option?.categoryId || "",
        query: suggestion.category ? "" : nextQuery,
      }),
    );
  };

  /*
   * Sizing tiers (same horizontal row on every screen, only the scale changes):
   *   base            < 480px   compact  (Mobile S / M / L)
   *   min-[480px]     480-767   medium   (large phones / small tablets)
   *   md              >= 768px  original desktop sizes (unchanged)
   */
  return (
    <form
      onSubmit={handleSubmit}
      className="relative mx-auto mt-2.5 flex w-full max-w-[960px] flex-row items-stretch gap-1.5 min-[480px]:mt-4 min-[480px]:gap-2 md:mt-7 md:gap-3"
    >
      {/* Single white card: [search | category] in one row */}
      <div
        className={`flex min-h-[36px] min-w-0 flex-1 flex-row items-center rounded-lg bg-white shadow-[0_6px_14px_rgba(0,0,0,0.22)] transition min-[480px]:min-h-[44px] min-[480px]:rounded-xl md:min-h-[58px] md:rounded-[18px] md:shadow-[0_16px_36px_rgba(0,0,0,0.24)] ${
          validationMessage ? "shadow-[0_16px_36px_rgba(239,68,68,0.16)]" : ""
        }`}
      >
        {/* Search input */}
        <label
          className={`relative flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-l-lg px-2 text-[#9aa7b8] transition min-[480px]:h-11 min-[480px]:gap-2 min-[480px]:rounded-l-xl min-[480px]:px-4 md:h-auto md:gap-3.5 md:rounded-l-[18px] md:rounded-r-none md:px-6 ${
            validationMessage ? "bg-red-50/70 text-red-500" : ""
          }`}
        >
          <Search
            size={22}
            strokeWidth={2}
            className="h-3.5 w-3.5 shrink-0 min-[480px]:h-4 min-[480px]:w-4 md:h-[22px] md:w-[22px]"
          />

          <span className="sr-only">{st("Search vehicles")}</span>

          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (validationMessage) {
                setValidationMessage("");
              }
            }}
            placeholder={st("Search vehicles, equipment, brands, dealers")}
            aria-invalid={Boolean(validationMessage)}
            aria-describedby={
              validationMessage ? "home-search-error" : undefined
            }
            className="w-full min-w-0 truncate text-ellipsis bg-transparent !text-[10px] md:!text-[16px] font-normal leading-none text-slate-900 outline-none placeholder:text-[#97a4b7]"
          />
          <SearchSuggestions
            query={query}
            categories={categoryOptions}
            onSelect={handleSuggestionSelect}
          />
        </label>

        {/* Category dropdown */}
        <div
          ref={categoryDropdownRef}
          className="relative flex h-9 shrink-0 border-l border-slate-100 px-1.5 min-[480px]:h-11 min-[480px]:px-3 md:h-auto md:min-h-0 md:w-auto md:px-4"
        >
          <button
            type="button"
            onClick={() => setIsCategoryOpen((previousValue) => !previousValue)}
            aria-haspopup="listbox"
            aria-expanded={isCategoryOpen}
            className="flex h-full w-full items-center justify-between gap-1 rounded-xl px-0.5 text-left outline-none transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#2454ef]/30 min-[480px]:gap-2 min-[480px]:px-1 md:gap-3 md:px-0 md:hover:bg-transparent"
          >
           <span className="min-w-0 max-w-[72px] truncate text-[10px] font-bold leading-4 text-[#2454ef] min-[480px]:max-w-[110px] md:max-w-none md:overflow-visible md:text-clip md:whitespace-normal md:break-words md:text-[15px]">
              {selectedCategoryLabel}
            </span>

            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors duration-200 min-[480px]:h-5 min-[480px]:w-5 md:h-8 md:w-8 ${
                isCategoryOpen
                  ? "bg-[#2454ef] text-white"
                  : "bg-[#eef3ff] text-[#2454ef]"
              }`}
            >
              <FaCaretDown
                size={17}
                strokeWidth={2.4}
                className={`h-2.5 w-2.5 transition-transform duration-200 min-[480px]:h-3 min-[480px]:w-3 md:h-[17px] md:w-[17px] ${
                  isCategoryOpen ? "rotate-180" : ""
                }`}
              />
            </span>
          </button>

          {isCategoryOpen && (
            <div
              role="listbox"
              aria-label={st("Select category")}
              className="absolute right-0 top-[calc(100%+10px)] z-50 max-h-[280px] w-[230px] max-w-[calc(100vw-48px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-left shadow-[0_18px_45px_rgba(15,23,42,0.16)] sm:left-auto sm:right-0 sm:top-[calc(100%+12px)] sm:max-h-none sm:w-max sm:max-w-none sm:min-w-[340px] sm:overflow-hidden"
            >
              <div>
                {categoryOptions.map((option) => {
                  const isSelected = selectedCategory === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleCategorySelect(option)}
                     className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-[11px] font-semibold transition-colors duration-150 md:text-[14px] sm:px-3.5 sm:py-2.5  ${
                        isSelected
                          ? "bg-[#f1f5ff] text-[#2454ef]"
                          : "text-slate-700 hover:bg-[#f8fafc] hover:text-[#2454ef]"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate text-[11px] leading-5 md:text-[14px] sm:whitespace-nowrap">
                        {st(option.label)}
                      </span>

                      {isSelected ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2454ef] text-white shadow-sm">
                          <Check size={12} strokeWidth={2.8} />
                        </span>
                      ) : (
                        <span className="h-5 w-5 shrink-0 rounded-full border border-slate-200 bg-white transition-colors group-hover:border-[#2454ef]/40" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Submit button - beside the card on every screen, same height as the card */}
      <button
        type="submit"
        className="max-w-[30%] shrink-0 truncate whitespace-nowrap rounded-lg bg-[#2454ef] px-3 !text-[10px] md:!text-[18px] font-bold text-white shadow-[0_6px_14px_rgba(36,84,239,0.28)] transition-all duration-200 hover:bg-[#1d48d6] active:translate-y-0 min-[480px]:min-h-[44px] min-[480px]:rounded-xl min-[480px]:px-5 md:max-w-none md:min-h-[58px] md:min-w-[124px] md:rounded-[18px] md:px-6  md:shadow-[0_16px_36px_rgba(36,84,239,0.28)] md:hover:-translate-y-0.5 md:hover:shadow-[0_18px_40px_rgba(36,84,239,0.36)]"
      >
        {st("Search")}
      </button>

      {validationMessage ? (
        <p
          id="home-search-error"
          className="absolute left-1 bottom-full z-10 mb-0.5 text-left text-[11px] font-semibold text-red-100 md:-bottom-6 md:left-3 md:top-auto md:mb-0 md:text-xs"
        >
          {validationMessage}
        </p>
      ) : null}
    </form>
  );
};

export default HomeSearchForm;