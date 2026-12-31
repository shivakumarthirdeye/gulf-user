"use client";

import { SITE_URL } from "@/config/env";
import { organizationSchema, serializeSchema } from "../metadata";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { getBrowseCountry } from "@/utils/countryRouting";
import { getPublicSeoSetting, getDetailSeoCountry } from "../api/seoApi";

// The root layout persists during navigation. Keep its schema aligned with the
// current country while preserving the server-rendered schema on initial loads.
export default function SitewideSeoSchema({ initialSeo, initialScope, initialLanguage }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const countryIso = getBrowseCountry(pathname)?.code.toUpperCase() || "";
  const resource = /^\/(listing|seller)\/[a-zA-Z0-9-]+$/.test(pathname) ? pathname : "";
  const scope = countryIso || resource;
  const key = `${scope}:${language}:${pathname}`;
  const [loaded, setLoaded] = useState({ key: `${initialScope}:${initialLanguage}:${pathname}`, seo: initialSeo });

  useEffect(() => {
    if (loaded.key === key) return;
    let active = true;
    const load = async () => {
      try {
        const country = countryIso || (resource ? await getDetailSeoCountry(resource) : "");
        const seo = await getPublicSeoSetting("footer", country);
        if (active) setLoaded({ key, seo });
      } catch {
        if (active) setLoaded({ key, seo: null });
      }
    };
    load();
    return () => { active = false; };
  }, [countryIso, resource, key, loaded.key]);

  const seo = loaded.key === key ? loaded.seo : null;
  const schema = organizationSchema(SITE_URL, seo?.metaDescription);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />;
}
