import { getServerTranslator, getServerLanguage } from "@/i18n/serverLanguage";
import { getServerCountry } from "@/services/countryContext.server";
import "./globals.css";

import localFont from "next/font/local";

import LocationSelectorModal from "@/components/location/LocationSelectorModal";
import StaticTextLocalizer from "@/components/i18n/StaticTextLocalizer";

import { AuthProvider } from "@/modules/auth/context/AuthContext";

import { LocationProvider } from "@/context/LocationContext";
import { LanguageProvider } from "@/context/LanguageContext";

import NotificationManager from "@/modules/notifications/components/NotificationManager";

import { ToastProvider } from "@/context/ToastContext";
import { isRtlLanguage } from "@/i18n/language";
import { getPublicSeoSettingServer } from "@/modules/seo/api/seoApi.server";
import { headers } from "next/headers";
import { SITE_URL } from "@/config/env";
import { cleanCanonicalUrl, isPrivateSeoPath } from "@/utils/countryRouting";
import SitewideSeoSchema from "@/modules/seo/components/SitewideSeoSchema";
import SiteVisitorTracker from "@/components/analytics/SiteVisitorTracker";
import NumberInputGuard from "@/components/common/NumberInputGuard";

const poppins = localFont({
  src: [
    { path: "./fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/Poppins-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Poppins-ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "./fonts/Poppins-Black.ttf", weight: "900", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
});

/**
 * Dynamic SEO metadata
 *
 * IMPORTANT: This is the metadata used for any route that does NOT
 * define its own `generateMetadata` (e.g. search/page.js, vehicle
 * listing pages, dealer profile pages all override this locally).
 *
 * Previously this always pulled "homepage" SEO settings, which meant
 * every page without its own override displayed homepage title/desc.
 * That's wrong — this should be the *global fallback*, so it now
 * reads from the "footer" record, since the footer settings are the
 * sitewide default (footer renders on every page, and has no route
 * of its own to attach metadata to).
 */
export async function generateMetadata() {
  const st = await getServerTranslator();
  const seo = await getPublicSeoSettingServer("footer");
  const pathname = (await headers()).get("x-gic-pathname") || "/";

  const metaTitle =
    seo?.metaTitle?.trim() || "GulfInCart";

  const metaDescription =
    seo?.metaDescription?.trim() ||
    "Vehicles and equipment marketplace for the GCC.";

  const keywords = seo?.keywords
    ? seo.keywords
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean)
    : [];

  return {
    alternates: {
      canonical: cleanCanonicalUrl(SITE_URL, pathname),
    },
    ...(isPrivateSeoPath(pathname) ? { robots: { index: false, follow: true } } : {}),
    title: metaTitle,

    description: metaDescription,

    ...(keywords.length > 0 && {
      keywords,
    }),

    icons: {
      icon: [
        {
          url: "/logo-for-favicon.png",
          type: "image/png",
        },
      ],
      shortcut: "/logo-for-favicon.png",
      apple: "/logo-for-favicon.png",
    },
  };
}

export default async function RootLayout({ children }) {
  const st = await getServerTranslator();
  // The sitewide Organization is always emitted with a stable identity.
  // The footer record supplies its optional country-specific description;
  // homepages emit their own WebSite linked to this Organization.
  const language = await getServerLanguage();
  const country = await getServerCountry();
  const seo = await getPublicSeoSettingServer("footer");

  const initialScope = country?.code.toUpperCase() || (await headers()).get("x-gic-seo-resource") || "";

  return (
    <html
      lang={language}
      dir={isRtlLanguage(language) ? "rtl" : "ltr"}
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <NumberInputGuard />
        <SiteVisitorTracker />
        <LanguageProvider initialLanguage={language}>
          <SitewideSeoSchema initialSeo={seo} initialScope={initialScope} initialLanguage={language} />
          <StaticTextLocalizer />
          <ToastProvider>
            <AuthProvider>
              <LocationProvider initialCountryIso={country?.code}>
                {children}

                <LocationSelectorModal />

                <NotificationManager />
              </LocationProvider>
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
