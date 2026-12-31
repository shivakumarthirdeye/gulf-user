import { CATEGORY_KEYS, getOptionLabel, getOptionValue, searchCategories } from "./search.config.js";

const normalizeText = (value = "") => String(value).toLowerCase().trim();

export const toTitleCase = (value = "") =>
  String(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const humanizeSlug = (value) =>
  value ? toTitleCase(String(value).replace(/[-_]+/g, " ")) : "";

export const getSearchQueryFromParams = (params) =>
  params.get("q") ||
  params.get("keyword") ||
  humanizeSlug(params.get("listing")) ||
  humanizeSlug(params.get("dealer")) ||
  "";

export const parseMultiValue = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const normalizeOptionToken = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const resolveFilterOptionValue = (options = [], rawValue = "") => {
  const normalizedRawValue = normalizeText(rawValue);
  const normalizedWithoutParentheses = normalizeText(
    String(rawValue).replace(/\([^)]*\)/g, ""),
  );
  const slugValue = getOptionValue(rawValue);

  const match = options.find((option) => {
    const value = String(getOptionValue(option) || normalizeOptionToken(getOptionLabel(option)));
    const label = getOptionLabel(option) || humanizeSlug(value) || "Other";
    const normalizedLabel = normalizeText(label);

    return (
      value === slugValue ||
      normalizedLabel === normalizedRawValue ||
      normalizedLabel === normalizedWithoutParentheses ||
      normalizedRawValue.startsWith(normalizedLabel) ||
      normalizedWithoutParentheses.startsWith(normalizedLabel) ||
      normalizedRawValue.endsWith(`-${value}`) ||
      normalizedRawValue.endsWith(`-${normalizedLabel}`) ||
      normalizedWithoutParentheses.endsWith(`-${value}`) ||
      normalizedWithoutParentheses.endsWith(`-${normalizedLabel}`)
    );
  });

  return match ? getOptionValue(match) : slugValue;
};

const resolveFacetQueryKey = (facetLabel = "", config) => {
  const normalizedFacet = normalizeText(facetLabel);

  if (!normalizedFacet) return "";

  const group = config.filterGroups.find((item) => {
    const labels = [item.label, item.key];

    if (item.queryKey === "type") {
      labels.push(config.typeFilterLabel);
    }

    return labels
      .filter(Boolean)
      .some((label) => normalizeText(label) === normalizedFacet);
  });

  return group?.queryKey || "";
};

export function normalizeLegacySearchFilters(nextParams, categoryKey) {
  let didChange = false;
  const legacyQuery =
    nextParams.get("keyword") ||
    humanizeSlug(nextParams.get("listing")) ||
    humanizeSlug(nextParams.get("dealer"));

  if (!nextParams.get("q") && legacyQuery) {
    nextParams.set("q", legacyQuery);
    didChange = true;
  }

  ["keyword", "listing", "dealer"].forEach((key) => {
    if (nextParams.has(key)) {
      nextParams.delete(key);
      didChange = true;
    }
  });

  if (
    categoryKey === CATEGORY_KEYS.COMMERCIAL &&
    nextParams.has("axle")
  ) {
    const legacyDriveValues = parseMultiValue(nextParams.get("axle"));
    const currentDriveValues = parseMultiValue(
      nextParams.get("driveConfiguration"),
    );
    const mergedDriveValues = Array.from(
      new Set([...currentDriveValues, ...legacyDriveValues]),
    );

    if (mergedDriveValues.length) {
      nextParams.set("driveConfiguration", mergedDriveValues.join(","));
    }

    nextParams.delete("axle");
    didChange = true;
  }

  const facet = nextParams.get("facet");
  const facetValue = nextParams.get("value");

  if (facet && facetValue) {
    const nextConfig = searchCategories[categoryKey];
    const queryKey = resolveFacetQueryKey(facet, nextConfig);

    if (queryKey) {
      const group = nextConfig.filterGroups.find(
        (item) => item.queryKey === queryKey,
      );
      const optionValue = resolveFilterOptionValue(
        group?.options || nextConfig.typeOptions || [],
        facetValue,
      );
      const values = parseMultiValue(nextParams.get(queryKey));

      if (!values.includes(optionValue)) {
        nextParams.set(queryKey, [...values, optionValue].join(","));
        didChange = true;
      }
    }
  }

  if (nextParams.has("facet") || nextParams.has("value")) {
    nextParams.delete("facet");
    nextParams.delete("value");
    didChange = true;
  }

  return didChange;
}
