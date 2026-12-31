"use client";

import { useEffect, useState } from "react";
import { Check, Star } from "lucide-react";
import { formatServicePrice, getServiceCountryCurrencyByName } from "@/constants/serviceLocations";

const statusConfig = {
  DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-600" },
  PENDING_REVIEW: { label: "Pending Review", className: "bg-amber-100 text-amber-700" },
  PUBLISHED: { label: "Active", className: "bg-emerald-100 text-emerald-700" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-700" },
  EXPIRED: { label: "Expired", className: "bg-slate-200 text-slate-500" },
};

const formatDaysUsedVsTotal = (listing, now) => {
  const durationLabel = listing?.planLimitsSnapshot?.listingDurationSnapshot;
  const totalDays = durationLabel ? parseInt(durationLabel, 10) : null;

  const startDate = listing?.publishedAt || listing?.submittedAt || listing?.createdAt;

  if (!totalDays || !startDate || !now) {
    return { totalDays: null, daysUsed: 0, percent: 0 };
  }

  const daysUsed = Math.max(
    0,
    Math.ceil((now - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))
  );

  const percent = Math.min(100, Math.round((daysUsed / totalDays) * 100));

  return { totalDays, daysUsed: Math.min(daysUsed, totalDays), percent };
};

const ListingHeaderStats = ({ listing, leadsCount }) => {
  const [now, setNow] = useState(null);
  const status = statusConfig[listing?.status] || statusConfig.DRAFT;
  const vehicleInfo = listing?.vehicleInfo || {};
  const pricing = listing?.pricing || {};
  const selectedCurrency =
    pricing.currency ||
    getServiceCountryCurrencyByName(listing?.location?.country);
  const { totalDays, daysUsed, percent } = formatDaysUsedVsTotal(listing, now);

  useEffect(() => {
    const timerId = window.setTimeout(() => setNow(Date.now()), 0);

    return () => window.clearTimeout(timerId);
  }, []);

  const listingAgeDays = listing?.createdAt && now
    ? Math.max(
        0,
        Math.floor((now - new Date(listing.createdAt).getTime()) / (1000 * 60 * 60 * 24))
      )
    : 0;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
          <Check size={12} />
          {status.label}
        </span>

        {listing?.addOns?.some((addOn) => /featured/i.test(addOn.planNameSnapshot)) && (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            <Star size={12} />
            Featured
          </span>
        )}

        {listing?.filledByAdmin?.isFilled && (
          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            Filled by admin
          </span>
        )}
      </div>

      <h1 className="mt-2 break-words text-xl font-bold text-slate-950 sm:text-2xl">
        {vehicleInfo.title || "Untitled Listing"}
      </h1>

      <p className="mt-1 text-sm text-slate-500">
        {vehicleInfo.manufacturingYear} · {vehicleInfo.mileage?.toLocaleString() || 0} km ·{" "}
        {vehicleInfo.fuelType || listing?.specs?.fuelType || "—"}
      </p>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
        <div>
          <p className="text-xs text-slate-400">Listing Price</p>
          <p className="break-words text-2xl font-bold text-blue-600">
            {formatServicePrice(pricing.price, {
              currency: selectedCurrency,
              listingType: listing?.listingType,
              rentalPrices: pricing.rentalPrices,
            })}
          </p>
        </div>

        {totalDays && (
          <div className="w-full flex-1 sm:min-w-[180px]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Listing Duration</span>
              <span>{daysUsed}/{totalDays} days</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-xl font-bold text-blue-600">{listing?.viewCount?.toLocaleString() || 0}</p>
          <p className="text-xs text-slate-400">Views / Impressions</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-xl font-bold text-emerald-600">{leadsCount ?? 0}</p>
          <p className="text-xs text-slate-400">Inquiries / Leads</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-xl font-bold text-amber-600">{listingAgeDays} Days</p>
          <p className="text-xs text-slate-400">Listing Age</p>
        </div>
      </div>
    </div>
  );
};

export default ListingHeaderStats;
