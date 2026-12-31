"use client";

import Image from "next/image";
import Link from "@/components/common/CountryLink";
import { useEffect, useState } from "react";
import { FaFacebookF, FaXTwitter, FaThreads, FaLinkedinIn, FaInstagram } from "react-icons/fa6";

import LanguageSelector from "@/components/layout/LanguageSelector";
import { useLanguage } from "@/context/LanguageContext";
import { COUNTRY_ROUTES } from "@/utils/countryRouting";
import { getCompanyProfileApi } from "@/modules/company/api/companyApi";
import { buildCategorySearchHref, CATEGORY_KEYS } from "@/modules/search/search.config";

const footerLinkHrefs = {
  Cars: buildCategorySearchHref(CATEGORY_KEYS.CARS),
  Motorcycles: buildCategorySearchHref(CATEGORY_KEYS.BIKES),
  "Commercial Vehicles": buildCategorySearchHref(CATEGORY_KEYS.COMMERCIAL),
  "Heavy Equipment": buildCategorySearchHref(CATEGORY_KEYS.HEAVY),
  Buggies: buildCategorySearchHref(CATEGORY_KEYS.BUGGY),
  Caravans: buildCategorySearchHref(CATEGORY_KEYS.CARAVAN),
  "Special Numbers": buildCategorySearchHref(CATEGORY_KEYS.SPECIAL_NUMBER),
  "List a Vehicle": "/list-a-vehicle",
  "Advertising Plans": "/profile/advertisements",
  "Pricing Plans": "/pricing-plans",
  "About Us": "/about-us",
  "Dealers directory": buildCategorySearchHref(CATEGORY_KEYS.DEALERS),
  Pricings: "/pricing-plans",
  "Contact us": "/contact-us",
  FAQ: "/faq",
  Career: "/career",
  Blogs: "/blogs",
  "Terms & Conditions": "/terms-and-conditions",
  "Privacy Policy": "/privacy-policy",
};

const footerGroups = [
  {
    title: "Quicklinks",
    titleKey: "quicklinks",
    links: ["Cars", "Motorcycles", "Commercial Vehicles", "Heavy Equipment", "Buggies", "Caravans", "Special Numbers"],
  },
  {
    title: "Sell Your Vehicle",
    titleKey: "sellYourVehicle",
    links: ["List a Vehicle", "Advertising Plans", "Pricing Plans"],
  },
  {
    title: "For Dealers",
    titleKey: "forDealers",
    links: ["Dealers directory", "Pricings"],
  },
  {
  title: "Support",
  titleKey: "support",
  links: ["About Us", "Contact us", "FAQ", "Career", "Blogs"],
},
  {
    title: "Legal",
    titleKey: "legal",
    links: ["Terms & Conditions", "Privacy Policy"],
  },
];

const socialItems = [
  { key: "f", label: "Facebook", href: "https://www.facebook.com/Gulfincart/", Icon: FaFacebookF },
  { key: "x", label: "X", href: "https://x.com/gulfincart", Icon: FaXTwitter },
  { key: "threads", label: "Threads", href: "https://www.threads.com/@gulfincart?hl=en", Icon: FaThreads },
  { key: "in", label: "LinkedIn", href: "https://www.linkedin.com/in/gulf-in-cart-39b25a396/", Icon: FaLinkedinIn },
  { key: "instagram", label: "Instagram", href: "https://www.instagram.com/gulfincart/", Icon: FaInstagram },
];

/*
  LAYOUT STRATEGY
  ---------------
  - The banner lives in its own layer (relative z-10) on the white page area.
  - The black footer block is pulled UP behind the banner with a negative
    margin (-mt-*), so the card straddles the white/black boundary:
    top part on white, bottom part on black.
  - The footer's top padding (pt-*) equals the overlap, so footer content
    always starts below the banner.
  - Banner background (all sizes): the globe image covers the whole card,
    content is placed ON TOP of the image (no blue strip, no stacking).
    Mobile/tablet: image pinned to the right so the globe stays visible.
    Desktop: centered.
  - To change how much of the card sits on black, change the paired values:
    -mt-16 / pt-16 (mobile), sm:-mt-20 / sm:pt-20, lg:-mt-24 / lg:pt-24.
    They must always be equal.
*/

const Footer = () => {
  const { st, t } = useLanguage();
  const [companyAddress, setCompanyAddress] = useState("");

  useEffect(() => {
    let isActive = true;

    getCompanyProfileApi()
      .then((profile) => {
        if (isActive) {
          setCompanyAddress(profile?.companyAddress || "");
        }
      })
      .catch(() => {
        if (isActive) {
          setCompanyAddress("");
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <footer className="mt-16 text-white sm:mt-20 lg:mt-24">
      {/* ---------- Promotional banner (sits on top of the black footer) ---------- */}
      <div className="site-container relative z-10">
        <section
          className="
            relative flex min-h-[300px] items-center overflow-hidden rounded-2xl
            bg-[#071a3d] bg-[url('/images/footer.webp')] bg-cover bg-no-repeat
            bg-[position:right_center] lg:bg-center
            px-5 py-8 shadow-2xl shadow-blue-950/30
            sm:min-h-[320px] sm:px-8 sm:py-12
            lg:min-h-[300px] lg:px-12 lg:py-14
            xl:mx-auto xl:w-[calc(100%-120px)]
          "
        >
          {/* Readability overlay for mobile/tablet only (text sits over the globe image) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#04122e]/85 via-[#04122e]/45 to-transparent lg:hidden"
          />

          <div className="relative z-10 max-w-[17rem] min-[420px]:max-w-xs sm:max-w-sm lg:max-w-md">
            <h2 className="text-balance text-xl font-bold leading-tight text-white min-[420px]:text-2xl sm:text-3xl">
              {t("footerHeadline")}
            </h2>

            <p className="mt-3 text-sm leading-6 text-blue-50 sm:mt-4 sm:text-base lg:mt-5 lg:text-lg">
              {t("footerSubhead")}
            </p>

            <Link
              href="/become-a-dealer"
              className="mt-5 inline-flex w-full justify-center rounded-lg border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:mt-6 sm:w-auto sm:px-8"
            >
              {t("becomeDealer")}
            </Link>
          </div>
        </section>
      </div>

      {/* ---------- Black footer block (pulled up behind the banner) ---------- */}
      <div className="relative -mt-16 rounded-t-3xl bg-[#050B17] pt-16 sm:-mt-20 sm:pt-20 lg:-mt-24 lg:pt-24">
        <div className="site-container">
          {/* ---------- Main footer content ---------- */}
          <nav aria-label="Browse by country" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-white/10 py-6 text-sm text-slate-300">
            {COUNTRY_ROUTES.map(({ code, name }) => <Link key={code} href={`/${code}`}>{st(name)}</Link>)}
          </nav>
          <div className="grid gap-10 py-10 sm:py-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,3fr)] lg:gap-12 lg:py-14">
            {/* Brand block */}
            <div>
              <Link
                href="/"
                aria-label={st("GulfInCart home")}
                className="inline-flex items-center"
              >
                <Image
                  src="/logo-for-footer.png"
                  alt="GulfInCart"
                  width={400}
                  height={400}
                  className="h-15 w-auto object-contain"
                />
              </Link>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-400 lg:max-w-xs">
                {t("footerDescription")}
              </p>
              {companyAddress ? (
                <p className="mt-3 max-w-md text-sm leading-6 text-slate-400 lg:max-w-xs">
                  {companyAddress}
                </p>
              ) : null}
              <div className="mt-5 flex gap-3">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs text-slate-300"
                  >
                    <item.Icon size={16} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Link groups: 2 cols mobile, 3 cols tablet, 5 cols desktop */}
            <div className="grid grid-cols-2 items-start gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-8">
              {footerGroups.map((group) => (
                <div key={group.title} className="min-w-0">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    {t(group.titleKey)}
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-slate-400 sm:space-y-3">
                    {group.links.map((link) => (
                      <li key={link}>
                        <Link
                          href={footerLinkHrefs[link] || "/"}
                          className="break-words transition hover:text-white"
                        >
                          {st(link)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {group.title === "Sell Your Vehicle" && (
                    <div className="mt-6">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        {t("languages")}
                      </h3>
                      <div className="mt-4 text-sm text-slate-400">
                        <LanguageSelector compact />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ---------- Bottom bar ---------- */}
          <div className="flex flex-col gap-3 border-t border-white/10 py-5 text-center text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:py-6 sm:text-start sm:text-sm">
            <p>{t("copyright")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
