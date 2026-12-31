"use client";

import MarketplaceImage from "@/components/common/MarketplaceImage";

import Link from "@/components/common/CountryLink";
import { BadgeCheck, Building2, MapPin, Star } from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";
import { buildCategorySearchHref, CATEGORY_KEYS } from "@/modules/search/search.config";
import { buildSellerPath } from "@/utils/seoSlug";

const fallbackImage = "/images/dealer.png";

const getYear = (dateValue) => {
  const year = new Date(dateValue).getFullYear();

  return Number.isFinite(year) ? year : "";
};

const getEstablishedYear = (dealer) => {
  const year = Number(dealer?.establishedYear);

  return Number.isInteger(year) && year > 0 ? year : getYear(dealer?.memberSince);
};

const formatInventory = (value, st) => {
  const count = Number(value);
  const safeCount = Number.isFinite(count) && count > 0 ? count : 0;

  return `${safeCount.toLocaleString("en-US")} ${st("Inventory")}`;
};

const getDealerImage = (dealer) =>
  dealer?.coverBannerUrl ||
  dealer?.coverImage ||
  dealer?.image ||
  dealer?.logoUrl ||
  fallbackImage;

const getDealerHref = (dealer) =>
  dealer?.sellerId || dealer?.id || dealer?._id
    ? buildSellerPath(dealer)
    : buildCategorySearchHref(CATEGORY_KEYS.DEALERS);

const getInitials = (name = "") =>
  String(name || "D")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

/*
 * Mobile (< 640px) uses the compact values; every `sm:` value is the ORIGINAL
 * value, so tablet / laptop / desktop sizing is unchanged.
 */
const DealerCard = ({ dealer, className = "" }) => {
  const { st } = useLanguage();
  const dealerName = dealer?.name || dealer?.business?.name || st("Verified Dealer");
  const ratingAverage = Number(dealer?.rating?.average || 0);
  const ratingCount = Number(dealer?.rating?.count || 0);
  const establishedYear = getEstablishedYear(dealer);
  const image = getDealerImage(dealer);
  const href = getDealerHref(dealer);
  const logoUrl = dealer?.logoUrl || dealer?.business?.logoUrl || "";

  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-lg border border-[#e6ebf3] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      <Link
        href={href}
        className="relative block aspect-[1.45] overflow-hidden bg-slate-100"
        aria-label={`${st("View Dealer")} ${dealerName}`}
      >
        <MarketplaceImage
          src={image}
          sizes="(min-width: 1024px) 300px, (min-width: 640px) 240px, 50vw"
          alt={`${dealerName} ${st("showroom")}`}
          className="scale-105 object-contain"
        />
        <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/60 to-transparent sm:h-20" />

        <span className="absolute bottom-2 left-2 flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-white/80 bg-white text-xs font-black text-[#2454ef] shadow-sm sm:bottom-3 sm:left-3 sm:h-12 sm:w-12 sm:rounded-xl sm:text-sm">
          {logoUrl ? (
            <MarketplaceImage src={logoUrl} sizes="(min-width: 640px) 48px, 36px" alt="" className="h-full w-full object-contain" />
          ) : (
            getInitials(dealerName)
          )}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <h3 className="flex min-w-0 items-start gap-1.5 text-sm font-black leading-5 text-[#2454ef] sm:text-[15px]">
          <Link href={href} className="line-clamp-2 min-w-0 hover:underline">
            {dealerName}
          </Link>
          <BadgeCheck
               size={24}
               fill="#22c55e"   // green badge
               stroke="#ffffff" // white checkmark
               strokeWidth={2}
             />
        </h3>

        <p className="mt-0.5 line-clamp-2 text-[11px] font-bold leading-4 text-slate-700 sm:mt-1 sm:line-clamp-1 sm:text-xs">
          {dealer?.category || st("Showroom & Dealer")}
        </p>

        <div className="mt-2 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5">
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-[3px] text-[10px] font-bold leading-none text-amber-800 sm:gap-1 sm:px-2 sm:py-1 sm:text-[11px]">
            <Star className="h-[11px] w-[11px] sm:h-3 sm:w-3" fill="currentColor" />
            {ratingAverage ? ratingAverage.toFixed(1) : "0.0"} ({ratingCount})
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-50 px-1.5 py-[3px] text-[10px] font-bold leading-none text-slate-600 sm:gap-1 sm:px-2 sm:py-1 sm:text-[11px]">
            <Building2 className="h-[11px] w-[11px] sm:h-3 sm:w-3" />
            {formatInventory(dealer?.listingsCount, st)}
          </span>
        </div>

        <div className="mt-auto pt-2 sm:pt-3">
          {establishedYear ? (
            <p className="mb-1.5 text-[10px] font-bold text-slate-600 sm:mb-2 sm:text-[11px]">
              {st("Estd.")} {establishedYear}
            </p>
          ) : null}

          <p className="flex min-w-0 items-start gap-1 text-[10px] font-semibold leading-[14px] text-slate-600 sm:items-center sm:gap-1.5 sm:text-[11px] sm:leading-normal">
            <MapPin className="mt-px h-3 w-3 shrink-0 sm:mt-0 sm:h-[13px] sm:w-[13px]" />
            <span className="min-w-0 break-words line-clamp-2 sm:line-clamp-none sm:truncate">
              {dealer?.location || st("Location not shared")}
            </span>
          </p>

          <Link
            href={href}
            className="mt-2.5 flex h-8 w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#2454ef] px-2 text-[11px] font-black text-white transition hover:bg-blue-700 min-[360px]:h-9 min-[360px]:text-xs sm:mt-4 sm:h-10 sm:px-3 sm:text-sm"
          >
            {st("View Dealer")}
          </Link>
        </div>
      </div>
    </article>
  );
};

export default DealerCard;
