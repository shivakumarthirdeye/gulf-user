"use client";

import Link from "next/link";
import ListingPriceEditor from "./ListingPriceEditor";
import { Eye, SquarePen, Trash2 } from "lucide-react";
import { getServiceCountryCurrencyByName } from "@/constants/serviceLocations";
import { formatListingPrice, getDaysColorClass } from "../listings.constants";

const getListingActionHref = (listing, isSold) => {
  if (isSold) return "";

  if (listing.status === "DRAFT") {
    if (listing.isBulkListing && listing.subscriptionUsed) {
      return `/bulk-listing/add-vehicle?subscriptionId=${listing.subscriptionUsed}&listingId=${listing._id}&step=${listing.currentStep || 4}`;
    }

    return `/list-a-vehicle?listingId=${listing._id}&step=${listing.currentStep || 1}`;
  }

  return `/profile/my-listings/${listing._id}/edit`;
};

const ListingsTable = ({
  tab,
  vehicles,
  onDelete,
  onRowClick,
  onPriceUpdated,
}) => {
  if (!vehicles.length) {
    return (
      <div className="rounded-xl bg-white p-8 text-center text-sm text-slate-400 shadow-sm sm:p-12">
        No vehicles found in this tab.
      </div>
    );
  }

  const showDays = tab === "all" || tab === "active" || tab === "sold";
  const showViews = tab === "all" || tab === "active" || tab === "sold";
  const showInteractions = tab === "sold";
  const showLeads = tab === "all" || tab === "active" || tab === "sold";
  const showStatus = tab === "pending" || tab === "rejected";
  const showReason = tab === "rejected";
  const showPrice = tab !== "rejected";
  const showSoldBadge = tab === "sold";

  return (
    <>
    <div className="space-y-3 sm:hidden">
      {vehicles.map((v) => {
        const isDraft = v.status === "DRAFT";
        const isSold = Boolean(v.isSold) || v.status === "SOLD";
        const isEditable = ["DRAFT", "PENDING_REVIEW", "REJECTED"].includes(v.status) && !isSold;
        const href = getListingActionHref(v, isSold);
        const price = formatListingPrice(
          v,
          v.pricing?.currency || getServiceCountryCurrencyByName(v.location?.country)
        );

        return (
          <article
            key={v._id}
            onClick={() => onRowClick(v)}
            className="cursor-pointer rounded-xl bg-white p-3 shadow-sm"
          >
            <div className="flex gap-3">
              <img
                src={
                  v.media?.featuredImage?.url ||
                  v.media?.images?.[0]?.url ||
                  "/images/placeholder-car.png"
                }
                alt={v.vehicleInfo?.title}
                className="h-20 w-24 shrink-0 rounded-lg bg-slate-100 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-bold text-slate-900">
                      {v.vehicleInfo?.title || "Untitled Draft"}
                    </p>
                    {v.filledByAdmin?.isFilled && (
                      <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                        Filled by admin
                      </span>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      {v.vehicleInfo?.manufacturingYear || "—"} • {v.vehicleInfo?.mileage?.toLocaleString() || 0} km
                    </p>
                  </div>
                  {showSoldBadge && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">
                      Sold
                    </span>
                  )}
                </div>

                {showPrice && (
                  <p className="mt-2 text-sm font-black text-blue-600">{price}</p>
                )}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-xs">
              {showDays && (
                <div>
                  <p className="text-slate-400">Days</p>
                  <p className={`font-bold ${getDaysColorClass(v.daysRemaining)}`}>
                    {isSold ? "Sold" : v.daysLabel || "—"}
                  </p>
                </div>
              )}
              {showViews && (
                <div>
                  <p className="text-slate-400">Views</p>
                  <p className="font-bold text-slate-700">{v.viewCount?.toLocaleString() ?? 0}</p>
                </div>
              )}
              {showLeads && (
                <div>
                  <p className="text-slate-400">Leads</p>
                  <p className="font-bold text-blue-600">{v.leadsCount ?? 0}</p>
                </div>
              )}
              {showStatus && (
                <div className="col-span-3">
                  <p className="text-slate-400">Status</p>
                  <p className={`font-bold ${tab === "pending" ? "text-amber-500" : "text-red-500"}`}>
                    {tab === "pending" ? "Pending for approval" : "Rejected"}
                  </p>
                </div>
              )}
              {showReason && (
                <div className="col-span-3 text-left">
                  <p className="text-slate-400">Reason</p>
                  <p className="font-semibold text-slate-700">{v.rejectionReason || "—"}</p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2" onClick={(event) => event.stopPropagation()}>
              {v.status === "PUBLISHED" && <ListingPriceEditor listing={v} onSaved={onPriceUpdated} />}
              {href ? (
                <Link
                  href={href}
                  className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-sm font-bold text-slate-600"
                >
                  {isEditable ? <SquarePen size={16} /> : <Eye size={16} />}
                  {isEditable ? "Edit" : "View"}
                </Link>
              ) : null}

              <button
                type="button"
                onClick={() => onDelete(v)}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-100 text-sm font-bold text-red-500"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </article>
        );
      })}
    </div>

    <div className="hidden overflow-x-auto rounded-xl bg-white shadow-sm sm:block">
      <table className="w-full min-w-[760px] text-sm sm:min-w-[800px]">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Vehicle</th>
            {showPrice && <th className="px-2 py-3 font-semibold">Price</th>}
            {showReason && <th className="px-2 py-3 font-semibold">Reason</th>}
            {showDays && <th className="px-2 py-3 font-semibold">Days</th>}
            {showViews && <th className="px-2 py-3 font-semibold">Views</th>}
            {showInteractions && <th className="px-2 py-3 font-semibold">Interactions</th>}
            {showLeads && <th className="px-2 py-3 font-semibold">Leads</th>}
            {showStatus && <th className="px-2 py-3 font-semibold">Status</th>}
            <th className="px-2 py-3 font-semibold">Actions</th>
            {showSoldBadge && <th className="px-2 py-3 font-semibold">Status</th>}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {vehicles.map((v) => {
            const isDraft = v.status === "DRAFT";
            const isSold = Boolean(v.isSold) || v.status === "SOLD";
            const isEditable = ["DRAFT", "PENDING_REVIEW", "REJECTED"].includes(v.status) && !isSold;
            const href = getListingActionHref(v, isSold);

            return (
              <tr
                key={v._id}
                onClick={() => onRowClick(v)}
                className="cursor-pointer transition-colors duration-150 hover:bg-slate-50"
              >
                <td className="px-4 py-4">
                  <div className="flex min-w-[220px] items-center gap-3">
                    <img
                      src={
                        v.media?.featuredImage?.url ||
                        v.media?.images?.[0]?.url ||
                        "/images/placeholder-car.png"
                      }
                      alt={v.vehicleInfo?.title}
                      className="h-12 w-16 rounded-lg bg-slate-100 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {v.vehicleInfo?.title || "Untitled Draft"}
                      </p>
                      {v.filledByAdmin?.isFilled && (
                        <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                          Filled by admin
                        </span>
                      )}
                      <p className="truncate text-xs text-slate-400">
                        {v.vehicleInfo?.manufacturingYear} • {v.vehicleInfo?.mileage?.toLocaleString() || 0} km •{" "}
                        {v.vehicleInfo?.fuelType || v.specs?.fuelType || "—"}
                      </p>
                    </div>
                  </div>
                </td>

                {showPrice && (
                  <td className="px-2 py-4 font-semibold">
                    {formatListingPrice(
                      v,
                      v.pricing?.currency || getServiceCountryCurrencyByName(v.location?.country)
                    )}
                    {v.status === "PUBLISHED" && (
                      <div className="mt-2" onClick={(event) => event.stopPropagation()}>
                        <ListingPriceEditor listing={v} onSaved={onPriceUpdated} />
                      </div>
                    )}
                  </td>
                )}

                {showReason && (
                  <td className="px-2 py-4 font-semibold">{v.rejectionReason || "—"}</td>
                )}

                {showDays && (
                  <td className={`px-2 py-4 font-semibold ${getDaysColorClass(v.daysRemaining)}`}>
                    {isSold ? "Sold" : v.daysLabel || "—"}
                  </td>
                )}

                {showViews && <td className="px-2 py-4">{v.viewCount?.toLocaleString() ?? 0}</td>}

                {showInteractions && (
                  <td className="px-2 py-4">{v.interactionsCount?.toLocaleString() ?? 0}</td>
                )}

                {showLeads && (
                  <td className="px-2 py-4 font-semibold text-blue-600">{v.leadsCount ?? 0}</td>
                )}

                {showStatus && (
                  <td className="px-2 py-4">
                    <span
                      className={`text-sm font-semibold ${
                        tab === "pending" ? "text-amber-500" : "text-red-500"
                      }`}
                    >
                      {tab === "pending" ? "Pending for approval" : "Rejected"}
                    </span>
                  </td>
                )}

                <td className="px-2 py-4" onClick={(event) => event.stopPropagation()}>
                  <div className="flex flex-wrap items-center gap-2">
                    {href ? (
                      <Link
                        href={href}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-slate-700"
                        aria-label={isEditable ? "Edit listing" : "View listing"}
                      >
                        {isEditable ? <SquarePen size={16} /> : <Eye size={16} />}
                      </Link>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => onDelete(v)}
                      className="text-red-400 transition hover:text-red-600"
                      aria-label="Delete listing"
                    >
                      <Trash2 size={16} />
                    </button>

                  </div>
                </td>

                {showSoldBadge && (
                  <td className="px-2 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      Sold
                    </span>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
};

export default ListingsTable;
