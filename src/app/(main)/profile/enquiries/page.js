"use client";

/* eslint-disable @next/next/no-img-element */

import { Clock, Eye, Loader2, Lock, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";
import { getSentLeadsApi } from "@/modules/leads/api/leadsApi";
import { listingHref } from "@/utils/countryRouting";

const formatPrice = (vehicle, currency) =>
  formatServicePrice(vehicle?.pricing?.price, {
    currency,
    listingType: vehicle?.listingType,
    rentalPrices: vehicle?.pricing?.rentalPrices,
  });

const getTitle = (lead) => lead.vehicleTitle || "Listing";

const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value))
    : "";

const getImage = (vehicle) =>
  vehicle?.media?.featuredImage?.url ||
  vehicle?.media?.images?.[0]?.url ||
  "/images/car1.png";

const getUnavailableReason = (vehicle = {}) => {
  if (vehicle.isSold) return "sold";
  if (vehicle.status === "EXPIRED") return "expired";

  const expiresAt = vehicle.expiresAt ? new Date(vehicle.expiresAt) : null;
  if (expiresAt && Number.isFinite(expiresAt.getTime()) && expiresAt <= new Date()) {
    return "expired";
  }

  return "";
};

const EnquiryCard = ({ currency, lead }) => {
  const { language } = useLanguage();
  const vehicle = lead.vehicle || {};
  const isAdvertisementEnquiry = lead.inquiryType === "advertisement";
  const isSellerProfileEnquiry =
    lead.inquiryType === "seller_profile" || (!isAdvertisementEnquiry && !lead.listingId);
  const unavailableReason =
    isSellerProfileEnquiry || isAdvertisementEnquiry ? "" : getUnavailableReason(vehicle);
  const unavailableLabel =
    unavailableReason === "sold"
      ? "Sold Out"
      : unavailableReason === "expired"
        ? "Expired"
        : "";

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative aspect-[1.38] bg-slate-100">
        {isSellerProfileEnquiry || isAdvertisementEnquiry ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 text-blue-600">
            <UserRound size={54} />
          </div>
        ) : (
          <img
            src={getImage(vehicle)}
            alt={getTitle(lead)}
            className={`h-full w-full object-cover ${unavailableReason ? "grayscale" : ""}`}
          />
        )}
        {unavailableReason ? <span className="absolute inset-0 z-10 bg-slate-950/35" /> : null}
        <span
          className={`absolute right-3 top-3 z-20 rounded-full bg-white px-3 py-1 text-xs font-bold ${
            unavailableReason ? "text-slate-800" : "text-emerald-600"
          }`}
        >
          {unavailableLabel ||
            (isAdvertisementEnquiry
              ? "Advertisement"
              : isSellerProfileEnquiry
                ? "Seller Enquiry"
                : "Enquired")}
        </span>
        {!isSellerProfileEnquiry && !isAdvertisementEnquiry ? (
          <span className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white">
            <Eye size={13} />
            {(vehicle.viewCount || 0).toLocaleString("en-US")}
          </span>
        ) : null}
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="break-words text-xl font-black text-slate-950">
              {isAdvertisementEnquiry
                ? lead.businessName || "Advertisement"
                : formatPrice(vehicle, currency)}
            </p>
            <h2 className="mt-1 break-words text-base font-black text-blue-600">{getTitle(lead)}</h2>
          </div>
          <span className="mt-1 flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-400">
            <Clock size={13} />
            {formatDateTime(lead.createdAt)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            isAdvertisementEnquiry && lead.contactMethod
              ? lead.contactMethod === "WHATSAPP"
                ? "WhatsApp"
                : "Call"
              : "",
            vehicle?.vehicleInfo?.manufacturingYear,
            vehicle?.vehicleInfo?.fuelType,
            vehicle?.vehicleInfo?.transmission,
          ]
            .filter(Boolean)
            .map((item) => (
              <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                {item}
              </span>
            ))}
        </div>
        <p className="mt-3 flex items-start gap-1 text-sm font-semibold text-slate-400">
          <MapPin size={14} />
          <span className="min-w-0 break-words">
            {isAdvertisementEnquiry
              ? lead.businessName || "Advertisement contact"
              : [vehicle?.location?.city, vehicle?.location?.country].filter(Boolean).join(", ") || "Location not shared"}
          </span>
        </p>
        {isAdvertisementEnquiry ? (
          <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
            This enquiry was sent from an advertisement contact.
          </div>
        ) : isSellerProfileEnquiry ? (
          <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
            This enquiry was sent directly to the seller profile.
          </div>
        ) : unavailableReason ? (
          <div className="mt-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-bold text-slate-600">
            <Lock size={16} />
            {unavailableLabel}
          </div>
        ) : (
          <Link
            href={listingHref(`/listing/${vehicle?._id || lead.listingId}`, language)}
            className="mt-5 flex h-11 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white"
          >
            View Details
          </Link>
        )}
      </div>
    </article>
  );
};

const EnquiriesContent = () => {
  const { selectedCountry } = useLocation();
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const [leads, setLeads] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    getSentLeadsApi({ limit: 50 })
      .then((result) => {
        if (isActive) setLeads(result.leads || []);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Enquired Vehicles</h1>
          <p className="mt-2 text-base font-medium text-slate-500">View All Notifications</p>

          {isLoading ? (
            <div className="mt-16 flex justify-center">
              <Loader2 className="animate-spin text-slate-400" />
            </div>
          ) : leads.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {leads.map((lead) => (
                <EnquiryCard key={lead._id} currency={selectedCurrency} lead={lead} />
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500 sm:p-12">
              You have not sent any enquiries yet.
            </div>
          )}
    </>
  );
};

export default function EnquiriesPage() {
  return <EnquiriesContent />;
}
