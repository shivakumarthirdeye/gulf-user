"use client";

import { Search, Tag } from "lucide-react";

const fallbackSuggestions = [
  "Toyota",
  "Mercedes",
  "BMW",
  "Nissan",
  "Range Rover",
  "Lexus",
  "Ford",
  "Volvo",
  "Honda",
  "Hyundai",
];

const normalize = (value = "") => String(value).trim().toLowerCase();

const SearchSuggestions = ({ query, categories = [], isOpen = true, onSelect }) => {
  const normalizedQuery = normalize(query);

  if (!isOpen || !normalizedQuery) return null;

  const categorySuggestions = categories
    .filter((item) => item?.label && item.value !== "all")
    .filter((item) => normalize(item.label).includes(normalizedQuery))
    .slice(0, 4)
    .map((item) => ({
      key: `category-${item.value}`,
      label: item.label,
      value: "",
      category: item.value,
      type: "Category",
      icon: Tag,
    }));

  const textSuggestions = fallbackSuggestions
    .filter((item) => normalize(item).includes(normalizedQuery))
    .slice(0, 5)
    .map((item) => ({
      key: `text-${item}`,
      label: item,
      value: item,
      type: "Suggestion",
      icon: Search,
    }));

  const suggestions = [...categorySuggestions, ...textSuggestions].slice(0, 6);

  if (!suggestions.length) return null;

  return (
    <div className="absolute inset-x-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-[0_20px_50px_rgba(15,23,42,0.18)]">
      {suggestions.map((suggestion) => {
        const Icon = suggestion.icon;

        return (
          <button
            key={suggestion.key}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect?.(suggestion)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-blue-50"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Icon size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-slate-900">
                {suggestion.label}
              </span>
              <span className="text-xs font-semibold text-slate-400">{suggestion.type}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default SearchSuggestions;
