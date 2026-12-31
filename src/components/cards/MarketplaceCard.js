"use client";
import { formatDaysAgo } from "@/i18n/formatters";

import MarketplaceImage from "@/components/common/MarketplaceImage";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Clock3, Eye, Lock, Rocket, Star } from "lucide-react";

import { getServicePriceParts } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import SaveVehicleButton from "@/modules/savedVehicles/components/SaveVehicleButton";
import { buildListingPath, buildSellerPath } from "@/utils/seoSlug";
import { listingHref } from "@/utils/countryRouting";

const MEDIA_RATIO = 4 / 3;
const MIN_VISIBLE_FRACTION = 0.85;

/* -------------------------------------------------------------------------- */
/*  Card size budget (local CSS)                                              */
/*                                                                            */
/*  1. OUTER RATIO (viewport media queries, same breakpoints as the ad):      */
/*       < 640px        -> 160 / 227                                          */
/*       640 - 1023px   -> 240 / 340                                          */
/*       >= 1024px      -> 300 / 425                                          */
/*     A grid spacer reserves the preferred height based on the column width. */
/*                                                                            */
/*  2. INNER LAYOUT (container queries / container units):                    */
/*     The article is an inline-size container. Every spacing / font size     */
/*     inside it is a clamp() on the ACTUAL CARD WIDTH (cqw), so a narrow     */
/*     card on a wide desktop viewport gets compact spacing, and a wide card  */
/*     gets roomier spacing.                                                  */
/*                                                                            */
/*  3. VERTICAL BUDGET:                                                       */
/*     The image frame keeps a 4:3 ratio. The card can grow to fit its         */
/*     information and actions when they need more than the preferred height. */
/*                                                                            */
/*  The viewport breakpoint at 1200px (single-line auto-scroll vs. desktop    */
/*  presentation) is intentionally unchanged.                                 */
/* -------------------------------------------------------------------------- */

const CARD_CSS = `
.mpc.mpc{
  box-sizing:border-box;
  display:grid;
  grid-template-columns:minmax(0,1fr);
  grid-template-rows:auto 1fr;
  align-self:start;
  width:100%;
  height:auto;
  container-type:inline-size;
  container-name:mpc;
}
.mpc::before{
  content:"";
  grid-area:1/1/3/2;
  align-self:start;
  width:100%;
  aspect-ratio:160/227;
}
@media (min-width:640px){.mpc::before{aspect-ratio:240/340}}
@media (min-width:1024px){.mpc::before{aspect-ratio:300/425}}

/* Static fallbacks (used only if container units are unsupported) */
.mpc-body{
  --mpc-pad:8px;
  --mpc-gap:4px;
  --mpc-price:13px;
  --mpc-sub:9px;
  --mpc-text:10px;
  --mpc-title:13px;
  --mpc-note:12px;
  --mpc-chip-py:2px;
  --mpc-act-gap:6px;
  --mpc-act-pt:6px;
  --mpc-cta:11px;
  --mpc-cta-px:8px;
  --mpc-st-py:4px;
  --mpc-st-px:8px;
  --mpc-badge:16px;
}
@supports (width:1cqw){
  .mpc-body{
    --mpc-pad:clamp(5px,2.4cqw,10px);
    --mpc-gap:clamp(2px,0.9cqw,6px);
    --mpc-price:clamp(13px,6.8cqw,18px);
    --mpc-sub:clamp(9px,3.9cqw,11px);
    --mpc-text:clamp(10px,4.2cqw,12px);
    --mpc-title:clamp(12px,5.4cqw,14px);
    --mpc-note:clamp(11px,4.6cqw,12px);
    --mpc-chip-py:clamp(1px,0.7cqw,3px);
    --mpc-act-gap:clamp(6px,2.4cqw,8px);
    --mpc-act-pt:clamp(4px,2cqw,8px);
    --mpc-cta:clamp(11px,5cqw,14px);
    --mpc-cta-px:clamp(8px,3cqw,16px);
    --mpc-st-py:clamp(3px,1.6cqw,8px);
    --mpc-st-px:clamp(8px,3cqw,12px);
    --mpc-badge:clamp(16px,6.5cqw,20px);
  }
}

/* Keep the photo frame consistent across cards with different details. */
.mpc-media{
  grid-area:1/1;
  width:100%;
  aspect-ratio:4/3;
}

/* The details take up any spare height so the actions stay at the bottom. */
.mpc-body{
  grid-area:2/1;
  display:flex;
  flex-direction:column;
  min-width:0;
  padding:var(--mpc-pad);
}
.mpc-info{flex:0 0 auto;min-width:0}
.mpc-gap{margin-top:var(--mpc-gap)}

/* Price row: the date yields before the price is truncated */
.mpc-price-row{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:clamp(4px,2.4cqw,12px);
  min-width:0;
}
.mpc-price-block{flex:0 1 auto;min-width:0}
.mpc-price,.mpc-price-sub{
  margin:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.mpc-price{
  font-size:var(--mpc-price);
  line-height:1.15;
  font-weight:800;
  color:#202124;
}
.mpc-price-sub{
  font-size:var(--mpc-sub);
  line-height:1.2;
  font-weight:600;
  color:#5f6368;
}
.mpc-date{
  flex:0 1000 auto;
  display:flex;
  align-items:center;
  gap:4px;
  min-width:0;
  margin:0;
  padding-top:2px;
  font-size:var(--mpc-sub);
  line-height:1.3;
  font-weight:600;
  color:#596171;
  white-space:nowrap;
}
.mpc-date-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mpc-clock{display:none;flex:none}
@container mpc (min-width:200px){.mpc-clock{display:block}}

.mpc-title-line{
  font-size:var(--mpc-title);
  line-height:1.3;
}
.mpc-chips{display:flex;flex-wrap:nowrap;align-items:center;gap:4px}
@container mpc (min-width:200px){.mpc-chips{gap:6px}}
.mpc-chip{
  display:inline-block;
  flex:none;
  white-space:nowrap;
  border-radius:9999px;
  background:#f5f5f6;
  color:#596171;
  padding:var(--mpc-chip-py) 6px;
  font-size:var(--mpc-sub);
  line-height:1.2;
  font-weight:600;
}
.mpc-loc{
  font-size:var(--mpc-text);
  line-height:1.3;
  font-weight:600;
  color:#596171;
}
.mpc-seller{
  font-size:var(--mpc-text);
  line-height:1.3;
  font-weight:700;
  color:#202124;
}
.mpc-badge{
  flex:none;
  width:16px;
  height:16px;
}
/* Reserve room for the verified badge on the seller row. */
.mpc-seller{min-height:16px}
@media (min-width:1200px){
  .mpc-badge{width:var(--mpc-badge);height:var(--mpc-badge)}
  .mpc-seller{min-height:var(--mpc-badge)}
}

/* Optional note: sm+ only (as before), limited to 2 lines so it can never
   take the space reserved for the actions. Full text is in the title attr. */
.mpc-note{
  display:none;
  margin:var(--mpc-gap) 0 0;
  font-size:var(--mpc-note);
  line-height:1.4;
  color:#64748b;
}
@media (min-width:640px){
  .mpc-note{
    display:-webkit-box;
    -webkit-box-orient:vertical;
    -webkit-line-clamp:2;
    line-clamp:2;
    overflow:hidden;
  }
}

.mpc-status{
  margin:var(--mpc-gap) 0 0;
  padding:var(--mpc-st-py) var(--mpc-st-px);
  border-radius:8px;
  background:#f1f5f9;
  color:#475569;
  font-size:var(--mpc-text);
  line-height:1.3;
  font-weight:700;
  overflow-wrap:anywhere;
}
@media (min-width:640px){.mpc-status{border-radius:12px}}

.mpc-actions{
  display:flex;
  flex:none;
  align-items:center;
  width:100%;
  margin-top:auto;
  gap:var(--mpc-act-gap);
  padding-top:calc(var(--mpc-gap) + var(--mpc-act-pt));
}
.mpc-cta{
  padding:0 var(--mpc-cta-px);
  font-size:var(--mpc-cta);
}
`;

/* -------------------------------------------------------------------------- */
/*  Auto scroll (used only below 1200px)                                      */
/* -------------------------------------------------------------------------- */

// Scrolling speed in px / second. Keep this LOW for a calm, readable motion.
const AUTO_SCROLL_SPEED = 12;
// Pause at the start/end of the row (ms)
const EDGE_PAUSE_MS = 1500;
// How long auto scroll waits after the user touches / hovers (ms)
const RESUME_DELAY_MS = 2000;

/**
 * Horizontal scroller that:
 *  - never truncates its content (children keep their full width)
 *  - hides the scrollbar
 *  - slowly auto-scrolls back and forth ONLY when content overflows
 *  - pauses while the user touches / hovers / wheels, then resumes
 *  - respects prefers-reduced-motion (user can still scroll manually)
 *  - only animates while visible on screen
 */
const AutoScrollX = ({ children, className = "" }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;

    if (!el || typeof window === "undefined") return undefined;

    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;

    if (reduceMotion) return undefined;

    const sign = window.getComputedStyle(el).direction === "rtl" ? -1 : 1;

    let raf = 0;
    let last = 0;
    let pos = 0; // float position (browsers may round scrollLeft)
    let dir = 1;
    let holdUntil = performance.now() + 1200;
    let pausedUntil = 0;
    let visible = true;

    const pause = () => {
      pausedUntil = Number.POSITIVE_INFINITY;
    };

    const resume = () => {
      pos = Math.abs(el.scrollLeft);
      pausedUntil = performance.now() + RESUME_DELAY_MS;
    };

    const tick = (now) => {
      raf = window.requestAnimationFrame(tick);

      const dt = Math.min(now - (last || now), 64) / 1000;
      last = now;

      if (!visible || now < holdUntil || now < pausedUntil) return;

      const max = el.scrollWidth - el.clientWidth;

      // Nothing overflowing (or hidden on desktop) -> nothing to animate.
      if (max <= 1) return;

      pos += dir * AUTO_SCROLL_SPEED * dt;

      if (pos >= max) {
        pos = max;
        dir = -1;
        holdUntil = now + EDGE_PAUSE_MS;
      } else if (pos <= 0) {
        pos = 0;
        dir = 1;
        holdUntil = now + EDGE_PAUSE_MS;
      }

      el.scrollLeft = sign * pos;
    };

    let observer;

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
        },
        { threshold: 0.1 },
      );
      observer.observe(el);
    }

    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchend", resume, { passive: true });
    el.addEventListener("touchcancel", resume, { passive: true });
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);
    el.addEventListener("wheel", resume, { passive: true });

    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("touchend", resume);
      el.removeEventListener("touchcancel", resume);
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
      el.removeEventListener("wheel", resume);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const getRelativeDate = (value, language = "en") => {
  if (!value) return "";

  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();

  if (!Number.isFinite(diffMs)) return "";

  const diffDays = Math.max(0, Math.floor(diffMs / 86400000));

  return formatDaysAgo(diffDays, language);
};

const isDealerProfileSeller = (sellerType, sellerId) => {
  const normalizedSellerType = String(sellerType || "").toLowerCase();
  const normalizedSellerId = String(sellerId || "").toLowerCase();

  return (
    normalizedSellerType === "dealer" ||
    normalizedSellerType === "admin" ||
    normalizedSellerId === "gulfincart"
  );
};

const MarketplacePriceBlock = ({ price, priceDetails, isNegotiable }) => {
  const { language, st } = useLanguage();
  const resolvedIsNegotiable = Boolean(
    isNegotiable ?? priceDetails?.isNegotiable,
  );

  if (priceDetails) {
    const { primary, secondary, isRental } = getServicePriceParts(
      priceDetails.value,
      {
        ...priceDetails,
        language,
        fallback: st("Price on request"),
        emptyFallback: st("Price on request"),
      },
    );

    return (
      <div className="mpc-price-block">
        <p className="mpc-price">{primary}</p>
        <p className="mpc-price-sub">
          {isRental && secondary.length
            ? secondary.join(" · ")
            : resolvedIsNegotiable
              ? st("Negotiable")
              : st("Fixed price")}
        </p>
      </div>
    );
  }

  if (!price) return null;

  return (
    <div className="mpc-price-block">
      <p className="mpc-price">{price}</p>
      <p className="mpc-price-sub">
        {resolvedIsNegotiable ? st("Negotiable") : st("Fixed price")}
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/*  Breakpoint rule:                                                          */
/*    max-[1199px]  -> small laptops & smaller (single line + auto scroll)    */
/*    min-[1200px]  -> original desktop behaviour                             */
/* -------------------------------------------------------------------------- */

const MarketplaceCard = ({
  image,
  imageVariants = [],
  imagePriority = false,
  href = "#",
  isFeatured = false,
  isBumpedToTop = false,
  title,
  price,
  priceDetails,
  meta = [],
  location,
  seller,
  sellerHref,
  sellerId,
  sellerType,
  sellerVerified = false,
  views,
  publishedAt,
  listingId,
  isSaved = false,
  cta = "View Details",
  actions = true,
  note,
  unavailableReason = "",
  isSold = false,
  isExpired = false,
  isNegotiable,
  className = "",
}) => {
  const { language, st } = useLanguage();
  const [coverImage, setCoverImage] = useState(null);
  const updateImageFit = useCallback((photo) => {
    if (!photo?.complete || !photo.naturalWidth || !photo.naturalHeight) return;

    const imageRatio = photo.naturalWidth / photo.naturalHeight;
    const visibleFraction = Math.min(imageRatio / MEDIA_RATIO, MEDIA_RATIO / imageRatio);
    setCoverImage(visibleFraction >= MIN_VISIBLE_FRACTION ? image : null);
  }, [image]);
  const relativeDate = getRelativeDate(publishedAt, language);
  const resolvedUnavailableReason =
    unavailableReason || (isSold ? "sold" : isExpired ? "expired" : "");
  const isUnavailable = Boolean(resolvedUnavailableReason);
  const unavailableLabel =
    resolvedUnavailableReason === "sold"
      ? st("Sold Out")
      : resolvedUnavailableReason === "expired"
        ? st("Expired")
        : st("Unavailable");
  const resolvedSeller =
    seller ||
    (sellerId
      ? sellerType === "dealer"
        ? st("Verified dealer")
        : st("Private seller")
      : "");
  const resolvedHref = listingHref(
    listingId && (!href || href === "#" || href === `/listing/${listingId}`)
      ? buildListingPath({ id: listingId, title, location })
      : href,
    language,
  );
  const resolvedSellerHref =
    isDealerProfileSeller(sellerType, sellerId) && !isUnavailable
      ? sellerHref ||
        (sellerId
          ? buildSellerPath({
              id:
                sellerType === "admin" || sellerId === "gulfincart"
                  ? "gulfincart"
                  : sellerId,
              name: resolvedSeller,
              location,
            })
          : "")
      : "";

  const MAX_DESKTOP = 4;
  const desktopMeta = meta.slice(0, MAX_DESKTOP);
  const hiddenDesktop = meta.length - MAX_DESKTOP;

  const renderSellerLabel = (cls) =>
    resolvedSellerHref ? (
      <Link
        href={resolvedSellerHref}
        className={`${cls} hover:text-[#2454ef] hover:underline`}
      >
        {resolvedSeller}
      </Link>
    ) : (
      <span className={cls}>{resolvedSeller}</span>
    );

  const photo = image ? (
    <MarketplaceImage
      ref={updateImageFit}
      src={image}
      variants={imageVariants}
      fill
      sizes="(min-width: 1024px) 300px, (min-width: 640px) 240px, 50vw"
      alt={`${title || "Marketplace listing"} image`}
      loading={imagePriority ? "eager" : undefined}
      fetchPriority={imagePriority ? "high" : undefined}
      className={coverImage === image ? "object-cover object-center" : "object-contain object-center"}
      onLoad={({ currentTarget }) => updateImageFit(currentTarget)}
    />
  ) : null;

  return (
    <article
      className={`mpc overflow-hidden rounded-xl border border-[#e6ebf3] bg-white shadow-sm transition sm:rounded-2xl ${
        isUnavailable ? "opacity-95" : "hover:-translate-y-0.5 hover:shadow-md"
      } ${className}`}
    >
      <style dangerouslySetInnerHTML={{ __html: CARD_CSS }} />

      {photo ? (
        <div className="mpc-media group relative overflow-hidden bg-slate-100">
          {isUnavailable ? (
            photo
          ) : (
            <Link
              href={resolvedHref}
              className="absolute inset-0 block"
              aria-label={
                language === "ar"
                  ? `عرض ${title || "إعلان المركبة"}`
                  : `View ${title || "marketplace listing"}`
              }
            >
              {photo}
            </Link>
          )}

          {isUnavailable ? (
            <>
              <span className="absolute inset-0 bg-slate-950/45" />
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[9px] font-black text-slate-900 shadow-sm sm:left-3 sm:top-3 sm:px-3 sm:py-1 sm:text-[11px]">
                <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                {unavailableLabel}
              </span>
            </>
          ) : null}

          {(isBumpedToTop || isFeatured) && !isUnavailable ? (
            <span
              className={`pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center justify-center rounded-full text-white shadow-sm sm:left-3 sm:top-3 ${
                isBumpedToTop
                  ? "h-6 w-6 bg-[#2454ef] sm:h-8 sm:w-8"
                  : "gap-0.5 bg-[#a95500] px-1.5 py-0.5 text-[9px] font-bold sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[11px]"
              }`}
              aria-label={st(isBumpedToTop ? "Bump to Top" : "Featured")}
            >
              {isBumpedToTop ? (
                <Rocket className="h-3 w-3 sm:h-4 sm:w-4" />
              ) : (
                <>
                  <Star
                    className="h-2.5 w-2.5 sm:h-3 sm:w-3"
                    fill="currentColor"
                  />
                  {st("Featured")}
                </>
              )}
            </span>
          ) : null}

          {views ? (
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-sm sm:bottom-2.5 sm:right-2.5 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
              <Eye className="h-2.5 w-2.5 sm:h-[13px] sm:w-[13px]" />
              {views}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="mpc-body">
        <div className="mpc-info">
          <div className="mpc-price-row">
            <MarketplacePriceBlock
              price={price}
              priceDetails={priceDetails}
              isNegotiable={isNegotiable}
            />

            {relativeDate ? (
              <p className="mpc-date" title={relativeDate}>
                <Clock3 size={13} className="mpc-clock" />
                <span className="mpc-date-text">{relativeDate}</span>
              </p>
            ) : null}
          </div>

          {/* ---------------------------- TITLE ---------------------------- */}
          {title ? (
            <>
              {/* < 1200px: single line, no truncate, slow auto scroll */}
              <AutoScrollX className="mpc-gap mpc-title-line min-[1200px]:hidden">
                {isUnavailable ? (
                  <span className="block w-max whitespace-nowrap font-bold text-slate-500">
                    {st(title)}
                  </span>
                ) : (
                  <Link
                    href={resolvedHref}
                    className="block w-max whitespace-nowrap font-bold text-[#2454ef] hover:text-blue-700"
                  >
                    {st(title)}
                  </Link>
                )}
              </AutoScrollX>

              {/* >= 1200px: single line with the full title available on hover. */}
              <div className="mpc-gap mpc-title-line hidden min-[1200px]:block">
                {isUnavailable ? (
                  <span
                    className="block truncate font-bold text-slate-500"
                    title={st(title)}
                  >
                    {st(title)}
                  </span>
                ) : (
                  <Link
                    href={resolvedHref}
                    className="block truncate font-bold text-[#2454ef] hover:text-blue-700"
                    title={st(title)}
                  >
                    {st(title)}
                  </Link>
                )}
              </div>
            </>
          ) : null}

          {/* ----------------------------- CHIPS ---------------------------- */}
          {meta.length ? (
            <AutoScrollX className="mpc-gap mpc-chips">
              {meta.map((item, index) => (
                <span key={`${item}-${index}`} className="mpc-chip">
                  {st(item)}
                </span>
              ))}
            </AutoScrollX>
          ) : null}

          {/* ---------------------------- LOCATION -------------------------- */}
          {location ? (
            <div className="mpc-gap mpc-loc">
              <AutoScrollX className="min-[1200px]:hidden">
                <span className="block w-max whitespace-nowrap">
                  {location}
                </span>
              </AutoScrollX>
              <p className="hidden truncate min-[1200px]:block">{location}</p>
            </div>
          ) : null}

          {/* ------------------------------ SELLER -------------------------- */}
          {resolvedSeller ? (
            <div className="mpc-gap mpc-seller flex min-w-0 items-center gap-1 sm:gap-1.5">
              <AutoScrollX className="min-w-0 min-[1200px]:hidden">
                {renderSellerLabel("block w-max whitespace-nowrap")}
              </AutoScrollX>

              {renderSellerLabel("hidden min-w-0 truncate min-[1200px]:block")}

              {sellerVerified ? (
                <BadgeCheck
                  fill="#22c55e"
                  stroke="#ffffff"
                  strokeWidth={2}
                  className="mpc-badge"
                />
              ) : null}
            </div>
          ) : null}

          {note ? (
            <p
              className="mpc-note"
              title={typeof note === "string" ? note : undefined}
            >
              {note}
            </p>
          ) : null}

          {isUnavailable ? (
            <p className="mpc-status">
              {st("This listing is")} {unavailableLabel.toLowerCase()}.
            </p>
          ) : null}
        </div>

        {(cta || actions) && !isUnavailable ? (
          <div className="mpc-actions">
            {cta ? (
              <Link
                href={resolvedHref}
                className="mpc-cta inline-flex h-9 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#2454ef] font-bold leading-none text-white transition hover:bg-blue-700 active:scale-[0.98]"
              >
                <span className="truncate whitespace-nowrap">{st(cta)}</span>
              </Link>
            ) : null}

            {actions ? (
              <div className="h-9 w-9 shrink-0 sm:w-10 [&>*]:h-full [&>*]:w-full">
                {/*
                  < 1200px: "Save" text is hidden (font-size 0) and only the
                  bookmark icon stays visible (svg gets a fixed size).
                */}
                <SaveVehicleButton
                  listingId={listingId}
                  initialSaved={isSaved}
                  className="flex h-full w-full items-center justify-center rounded-xl bg-[#f7f7f8] text-[#2454ef] transition hover:bg-blue-50 max-[1199px]:gap-0 max-[1199px]:!text-[0px] max-[1199px]:[&_svg]:!h-[18px] max-[1199px]:[&_svg]:!w-[18px]"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
};

export default MarketplaceCard;
