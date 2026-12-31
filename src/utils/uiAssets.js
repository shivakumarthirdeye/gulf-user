// Base URL for UI/static assets. Read only from NEXT_PUBLIC_UI_ASSET_BASE_URL
// (.env files / hosting env vars). No bucket is hardcoded here.
// Kept free of imports because some tests load this file as a standalone module.
const RAW_UI_ASSET_BASE_URL = process.env.NEXT_PUBLIC_UI_ASSET_BASE_URL || "";

if (!RAW_UI_ASSET_BASE_URL && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_UI_ASSET_BASE_URL is not set. Add it to the environment (e.g. Vercel project settings).",
  );
}

export const UI_ASSET_BASE_URL = RAW_UI_ASSET_BASE_URL.replace(/\/+$/, "");

export const getUiAssetUrl = (path = "") =>
  `${UI_ASSET_BASE_URL}/${String(path).replace(/^\/+/, "")}`;
