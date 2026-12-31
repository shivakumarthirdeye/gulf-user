"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Star,
  Plus,
} from "lucide-react";
import { StepHeading } from "../shared/FormFields";
import MapPreview from "../shared/MapPreview";
import {
  getMyListingsApi,
} from "@/modules/vehicleListing/api/vehicleListingApi";
import {
  getListingCardMeta,
  getListingCardTitle,
} from "@/modules/vehicleListing/utils/listingCardMeta";
import MarketplaceCard from "@/components/cards/MarketplaceCard";
import { formatServicePrice } from "@/constants/serviceLocations";
import { formatPhoneNumber } from "@/utils/formatPhoneNumber";

const DAY_LABELS = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const DAY_ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function PreviewStat({ value, label }) {
  return (
    <div className="border-r border-slate-100 py-4 last:border-0">
      <p className="text-xl font-bold text-blue-600">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

const formatCompactNumber = (value) =>
  new Intl.NumberFormat("en-US", {
    notation: Number(value || 0) >= 1000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(Number(value || 0));

const getLocationText = (location) => {
  if (!location) return "";
  if (typeof location === "string") return location;

  return [location.city, location.governorate, location.country]
    .filter(Boolean)
    .join(", ");
};

function normalizeListing(item, idx, { countryName, sellerName }) {
  const listingId = item._id || item.id || idx;
  const pricing = item.pricing || {};
  const vehicleInfo = item.vehicleInfo || {};
  const title =
    getListingCardTitle(item) ||
    [vehicleInfo.brand?.name, vehicleInfo.catalogModel?.name].filter(Boolean).join(" ") ||
    "Untitled listing";

  return {
    id: listingId,
    listingId,
    title,
    price: formatServicePrice(pricing.price ?? item.price, {
      currency: pricing.currency || item.currency,
      countryName,
      listingType: item.listingType,
      rentalPrices: pricing.rentalPrices || item.rentalPrices,
    }),
    priceDetails: {
      value: pricing.price ?? item.price,
      currency: pricing.currency || item.currency,
      countryName,
      listingType: item.listingType,
      rentalPrices: pricing.rentalPrices || item.rentalPrices,
      isNegotiable: item.isNegotiable ?? pricing.isNegotiable,
    },
    isNegotiable: item.isNegotiable ?? pricing.isNegotiable,
    image:
      item.media?.featuredImage?.url ||
      item.coverImageUrl ||
      item.coverImagePreview ||
      item.images?.[0]?.url ||
      item.images?.[0]?.preview ||
      item.photos?.[0] ||
      item.image ||
      null,
    meta: getListingCardMeta(item),
    location: getLocationText(item.location),
    seller: sellerName,
    sellerType: "dealer",
    sellerVerified: true,
    views: item.views || item.viewCount || 0,
    enquiries: item.leadsCount || 0,
    publishedAt: item.publishedAt,
    isFeatured: Boolean(item.promotions?.isFeatured || item.isFeatured),
    isBumpedToTop: Boolean(
      item.promotions?.isBumpedToTop ||
        item.isBumpedToTop ||
        item.bumpToTop?.isActive
    ),
  };
}

// Same coordinate extraction used in LocationStep.jsx — kept local here
// rather than imported so this component doesn't depend on LocationStep's
// internals; if you'd rather share one implementation, export
// parseGoogleMapsUrl from LocationStep.jsx and import it here instead.
function extractCoordsFromUrl(url) {
  if (!url) return null;

  let match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  match = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  match = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };

  return null;
}

export default function PreviewStep({ draft, dealerId }) {
  const hours = useMemo(() => (Array.isArray(draft.hours) ? draft.hours : []), [draft.hours]);
  const [listings, setListings] = useState([]);
  const [totalListings, setTotalListings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [shareStatus, setShareStatus] = useState("");
  const businessName = draft.business?.name || "Your Business Name";
  const country = draft.location?.country || "";

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const myListings = await getMyListingsApi({
          status: "PUBLISHED",
          activeOnly: true,
          limit: 6,
        });
        const rawItems = Array.isArray(myListings) ? myListings : myListings?.items || [];
        const normalized = rawItems.map((item, index) =>
          normalizeListing(item, index, { countryName: country, sellerName: businessName })
        );

        if (!cancelled) {
          setListings(normalized);
          setTotalListings(myListings?.pagination?.totalItems ?? normalized.length);
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to load current user's active listings", err);
        if (!cancelled) {
          setListings([]);
          setTotalListings(0);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [businessName, country]);

  const weeklyHours = useMemo(() => {
    const byDay = Object.fromEntries(hours.map((item) => [item.day, item]));
    return DAY_ORDER.map((day) => byDay[day]).filter(Boolean);
  }, [hours]);

  const coords = useMemo(
    () => extractCoordsFromUrl(draft.location?.googleMapsUrl),
    [draft.location?.googleMapsUrl]
  );

  const category = draft.business?.category || "Business Category";
  const vehicleCategories = Array.isArray(draft.business?.vehicleCategories)
    ? draft.business.vehicleCategories
    : [];
  const vehicleBrands = Array.isArray(draft.business?.vehicleBrands)
    ? draft.business.vehicleBrands
    : [];
  const rating = draft.rating?.average ?? "4.9";
  const reviewCount = draft.rating?.count ?? 0;
  const isApproved = String(draft?.status || "").toUpperCase() === "APPROVED";
  const stats = useMemo(
    () =>
      listings.reduce(
        (totals, item) => ({
          views: totals.views + Number(item.views || 0),
          enquiries: totals.enquiries + Number(item.enquiries || 0),
        }),
        { views: 0, enquiries: 0 }
      ),
    [listings]
  );
  const contactNumbers = [
    draft.business?.phone,
    draft.business?.phone2,
    draft.business?.phone3,
  ].filter(Boolean);
  const primaryPhone = contactNumbers[0] || "";
  const whatsappNumber = draft.business?.whatsapp || primaryPhone;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${String(whatsappNumber).replace(/\D/g, "")}`
    : undefined;
  const contactHref = primaryPhone
    ? `tel:${primaryPhone}`
    : draft.business?.email
    ? `mailto:${draft.business.email}`
    : undefined;
  const dealerPageUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/seller/${dealerId || draft._id || ""}`
      : "";
  const selectedFeaturedDealerAddOn = (draft.selectedAddOns || []).find(
    (addOn) => addOn?.promotionType === "FEATURED_DEALER"
  );

  const handleShare = async () => {
    if (!dealerPageUrl) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: businessName,
          url: dealerPageUrl,
        });
      } else {
        await navigator.clipboard.writeText(dealerPageUrl);
        setShareStatus("Copied");
        window.setTimeout(() => setShareStatus(""), 1800);
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        console.error("Unable to share dealer page", error);
      }
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <StepHeading
        title="Dealer Page Preview"
        description="This is how your business showroom will appear to buyers."
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        {/* Mock top nav, matching the GulfInCart storefront chrome */}
        <div className="flex items-center justify-between bg-slate-950 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded bg-blue-600" />
            <span className="text-sm font-semibold text-white">
              GulfInCart
            </span>
          </div>
          <div className="hidden h-8 flex-1 max-w-md mx-6 rounded-md bg-slate-800 sm:block" />
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
              Saved
            </span>
            <span className="rounded-md bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
              Sign in
            </span>
          </div>
        </div>

        {/*
          Cover banner. FIX: kept `relative` but made it explicitly z-0 so
          it's clear this stacking context is meant to sit BELOW the logo
          avatar below (which is now z-10). Previously this being the only
          positioned element of the two caused it to paint above the
          static logo avatar wherever they overlapped, hiding its top
          half.
        */}
        <div className="relative z-0 flex h-40 items-center justify-center bg-slate-100">
          {draft.branding?.coverUrl ? (
            <img
              src={draft.branding.coverUrl}
              alt="Cover banner"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-sm text-slate-400">Cover banner</span>
          )}
          {selectedFeaturedDealerAddOn ? (
            <span className="absolute right-4 top-4 rounded-md bg-slate-950/60 px-3 py-1 text-[11px] text-white">
              Featured Dealer placement
            </span>
          ) : null}
        </div>

        {/* Business header row */}
        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4">
              {/*
                FIX: added `relative z-10` so this avatar is a positioned
                element with a higher stack order than the cover banner
                above. Without `relative`, this div was `static`, and
                static elements always paint BELOW positioned elements
                (the cover banner), no matter which one comes first in the
                DOM — that's what was hiding the top half of the logo.
              */}
              <div className="-mt-10 relative z-10 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-slate-100 shadow">
                {draft.branding?.logoUrl ? (
                  <img
                    src={draft.branding.logoUrl}
                    alt="Business logo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Plus className="text-slate-400" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xl font-bold text-slate-900">
                    {businessName}
                  </p>
                  {isApproved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                      Verified Dealer
                    </span>
                  ) : null}
                </div>
                {/*
                  FIX: rating styling. Previously `text-amber-500` was
                  applied to the whole wrapping span (star + "4.9" +
                  "(0 reviews)"), so the entire rating block rendered
                  orange/bold — that's the image2 mismatch. Only the star
                  icon should be amber; the rating number should match the
                  neutral slate-600 tone of the rest of the row, and the
                  review count should be a lighter slate-400, matching
                  image1. Font sizes are untouched (still text-sm from the
                  parent <p>) — only color/weight distribution changed.
                */}
                <p className="flex items-center gap-1 text-sm text-slate-500">
                  {category}
                  {country && <> · {country}</>}
                  <span className="ml-1 inline-flex items-center gap-1 text-slate-600">
                    <Star size={12} className="fill-amber-500 text-amber-500" />
                    {rating}{" "}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <a
                href={whatsappHref}
                target={whatsappHref ? "_blank" : undefined}
                rel={whatsappHref ? "noreferrer" : undefined}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white"
              >
                WhatsApp
              </a>
              <a
                href={contactHref}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Contact
              </a>
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                {shareStatus || "Share"}
              </button>
            </div>
          </div>
          {contactNumbers.length > 0 ? (
            <p className="mt-3 text-xs font-semibold text-slate-400">
              Contact numbers:{" "}
              {contactNumbers
                .map((number) => formatPhoneNumber(number, draft.location?.countryIso))
                .join(" · ")}
            </p>
          ) : null}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 border-t border-slate-100 text-center">
          <PreviewStat value={formatCompactNumber(totalListings)} label="Active Listings" />
          <PreviewStat value={formatCompactNumber(stats.views)} label="Views" />
          <PreviewStat value={formatCompactNumber(stats.enquiries)} label="Enquiries" />
          <PreviewStat value={rating} label="Rating" />
        </div>

        {/* Listings */}
        <div className="border-t border-slate-100 p-5">
          {(vehicleCategories.length > 0 || vehicleBrands.length > 0) && (
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              {vehicleCategories.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase text-slate-400">
                    Vehicle Categories
                  </p>
                  <p className="text-sm text-slate-600">{vehicleCategories.join(", ")}</p>
                </div>
              )}
              {vehicleBrands.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase text-slate-400">
                    Vehicle Brands
                  </p>
                  <p className="text-sm text-slate-600">{vehicleBrands.join(", ")}</p>
                </div>
              )}
            </div>
          )}

          <h4 className="mb-3 font-semibold text-slate-800">
            Active Listings{" "}
            <span className="font-normal text-slate-400">(Preview)</span>
          </h4>

          {loading ? (
            <p className="text-sm text-slate-400">Loading listings…</p>
          ) : listings.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {listings.map((item) => (
                <MarketplaceCard
                  key={item.id}
                  image={item.image}
                  title={item.title}
                  price={item.price}
                  priceDetails={item.priceDetails}
                  isNegotiable={item.isNegotiable}
                  meta={item.meta}
                  location={item.location}
                  seller={item.seller}
                  sellerType={item.sellerType}
                  sellerVerified={item.sellerVerified}
                  views={item.views}
                  publishedAt={item.publishedAt}
                  listingId={item.listingId}
                  isFeatured={item.isFeatured}
                  isBumpedToTop={item.isBumpedToTop}
                  actions={false}
                  className="h-full"
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              Approved active listings from this business account will appear here after activation.
            </p>
          )}
        </div>

        {/* Hours + Map */}
        <div className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <h4 className="mb-3 text-sm font-semibold text-slate-800">
              Business Hours
            </h4>
            {weeklyHours.length > 0 ? (
              <div className="space-y-1.5">
                {weeklyHours.map((item) => (
                  <div
                    key={item.day}
                    className="flex justify-between text-sm text-slate-600"
                  >
                    <span>{DAY_LABELS[item.day] || item.day}</span>
                    <span>
                      {!item.open
                        ? "Closed"
                        : item.open24Hours
                        ? "Open 24 Hours"
                        : `${item.opens || "--:--"}–${item.closes || "--:--"}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                No hours set yet
              </p>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-100">
            {coords ? (
              <MapPreview
                lat={coords.lat}
                lng={coords.lng}
                zoom={14}
                className="h-full min-h-[160px] w-full"
              />
            ) : (
              <div className="relative flex h-full min-h-[160px] items-center justify-center bg-emerald-50">
                <MapPin className="text-blue-600" size={30} />
              </div>
            )}
          </div>
        </div>

        {selectedFeaturedDealerAddOn ? (
          <div className="border-t border-slate-100 bg-slate-50 py-4 text-center text-xs text-slate-400">
            Featured Dealer add-on selected for eligible GulfInCart placements
          </div>
        ) : null}
      </div>
    </div>
  );
}
