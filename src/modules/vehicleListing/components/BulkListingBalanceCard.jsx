"use client";

import { ArrowRight, Layers3 } from "lucide-react";
import Link from "next/link";

import {
  formatBulkListingCount,
  getBulkListingBalanceHref,
} from "@/modules/vehicleListing/utils/bulkListingBalance";

const toneClass = {
  profile:
    "border-blue-100 bg-blue-50/80 px-4 py-3 text-blue-950 sm:px-5",
  sidebar:
    "border-blue-100 bg-blue-50 px-3 py-3 text-blue-950",
  navbar:
    "border-blue-100 bg-blue-50 px-2.5 py-2 text-blue-950",
};

const iconClass = {
  profile: "h-9 w-9 rounded-xl",
  sidebar: "h-8 w-8 rounded-lg",
  navbar: "h-7 w-7 rounded-md",
};

export default function BulkListingBalanceCard({
  balance,
  className = "",
  variant = "profile",
}) {
  if (!balance) return null;

  const href = getBulkListingBalanceHref(balance);
  const remaining = formatBulkListingCount(balance.remainingListings);
  const maxListings = formatBulkListingCount(balance.maxListings);
  const usedListings = balance.usedListings || 0;
  const reservedListings = balance.reservedListings || 0;
  const isCompact = variant !== "profile";

  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl border shadow-sm transition hover:border-blue-200 hover:bg-blue-100/70 ${toneClass[variant]} ${className}`}
    >
      <span
        className={`grid shrink-0 place-items-center bg-blue-600 text-white ${iconClass[variant]}`}
      >
        <Layers3 size={isCompact ? 16 : 18} strokeWidth={2.1} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-black leading-4">
          Bulk Listing Balance
        </span>
        <span className="mt-0.5 block truncate text-[11px] font-bold text-blue-700">
          {remaining} left
          {!isCompact ? ` of ${maxListings}` : ""}
        </span>
        {!isCompact ? (
          <span className="mt-1 block truncate text-[11px] font-semibold text-slate-500">
            {usedListings} used
            {reservedListings ? `, ${reservedListings} draft/pending` : ""}
          </span>
        ) : null}
      </span>

      {!isCompact ? (
        <ArrowRight size={16} className="shrink-0 text-blue-600" />
      ) : null}
    </Link>
  );
}
