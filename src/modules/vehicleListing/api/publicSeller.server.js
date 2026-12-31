import { cache } from "react";
import { API_BASE_URL } from "@/config/env";
import { PUBLIC_SELLER_PAGE_SIZE } from "./publicSellerQuery.js";

// Share the fresh guest payload across the page, metadata and SEO country lookup.
export const getInitialPublicSeller = cache(async (sellerId, language) => {
  const query = new URLSearchParams({ limit: String(PUBLIC_SELLER_PAGE_SIZE) });
  if (language === "ar") query.set("lang", "ar");

  const response = await fetch(
    `${API_BASE_URL}/vehicle-listings/sellers/${encodeURIComponent(sellerId)}?${query}`,
    { cache: "no-store" },
  );
  const payload = response.ok ? await response.json() : null;

  return { status: response.status, ok: response.ok, data: payload?.data };
});
