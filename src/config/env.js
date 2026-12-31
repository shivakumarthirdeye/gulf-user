// In production builds these must come from the environment (e.g. Vercel
// project settings) — a missing value fails the build instead of shipping
// localhost URLs. Localhost defaults apply only to local development.
//
// Next.js inlines NEXT_PUBLIC_* values only when they are read literally
// as process.env.NAME, so each variable is spelled out below.

import { UI_ASSET_BASE_URL as ASSET_BASE_URL } from "../utils/uiAssets.js";

const isProduction = process.env.NODE_ENV === "production";

const requireInProduction = (value, name, devDefault) => {
  if (value) return value;
  if (isProduction) {
    throw new Error(`${name} is not set. Add it to the environment (e.g. Vercel project settings).`);
  }
  return devDefault;
};

export const API_BASE_URL = requireInProduction(
  process.env.NEXT_PUBLIC_API_BASE_URL,
  "NEXT_PUBLIC_API_BASE_URL",
  "http://localhost:8080/api/v1"
);

export const DEALER_DASHBOARD_URL = requireInProduction(
  process.env.NEXT_PUBLIC_DEALER_DASHBOARD_URL,
  "NEXT_PUBLIC_DEALER_DASHBOARD_URL",
  "http://localhost:5175"
);

export const SITE_URL = requireInProduction(
  process.env.NEXT_PUBLIC_SITE_URL,
  "NEXT_PUBLIC_SITE_URL",
  "http://localhost:3000"
)
  .replace(/^https:\/\/gulfincart\.com(?=\/|$)/, "https://www.gulfincart.com")
  .replace(/\/$/, "");

// Single source of truth lives in utils/uiAssets.js (it also throws in production when unset).
export const UI_ASSET_BASE_URL = ASSET_BASE_URL;

export const API_WITH_CREDENTIALS =
  process.env.NEXT_PUBLIC_API_WITH_CREDENTIALS !== "false";
