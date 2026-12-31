"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { API_BASE_URL } from "@/config/env";
import { getBrowseCountry } from "@/utils/countryRouting";
import { scheduleVisitorTracking } from "@/utils/siteVisitor.mjs";

export default function SiteVisitorTracker() {
  const pathname = usePathname();
  const countryIso = getBrowseCountry(pathname || "")?.code.toUpperCase();

  useEffect(() => scheduleVisitorTracking(window, API_BASE_URL, countryIso), [countryIso]);
  return null;
}
