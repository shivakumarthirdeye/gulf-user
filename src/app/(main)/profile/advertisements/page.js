"use client";

/* eslint-disable @next/next/no-img-element */

import {
  Download,
  FileText,
  Grid2X2,
  Megaphone,
  Monitor,
  MoreVertical,
  Plus,
  Eye,
  Pencil,
  RotateCcw,
  Smartphone,
  Tablet,
  Tag,
  Wallet,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ROUTES } from "@/constants/routes";
import AdCreationWizard from "@/modules/advertisement/components/AdCreationWizard";
import {
  endMyAdvertisementApi,
  getAdvertisementSubscriptionsApi,
  getMyAdvertisementByIdApi,
  getMyAdvertisementsApi,
  verifyTapAdvertisementPaymentApi,
} from "@/modules/advertisement/api/advertisementApi";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";
import { clearPendingPaymentRedirect } from "@/modules/payment/paymentPopup";
import CountryComingSoonPanel from "@/modules/subscription/components/CountryComingSoonPanel";

export const categoryConfig = {
  HOME_PAGE_BANNER: {
    title: "Home Page Banner",
    subtitle: "Top placement - highest visibility",
    detailTitle: "Home PageBanner",
    dimensions: "1440 x 300 px",
    deviceDimensions: {
      desktop: { width: 1440, height: 300 },
      tablet: { width: 1024, height: 213 },
      mobile: { width: 816, height: 300 },
    },
    icon: Grid2X2,
  },
  LISTING_BANNER: {
    title: "Listing Page Banner",
    subtitle: "Shown inside listing detail pages",
    detailTitle: "Listing Page Banner",
    dimensions: "1440 x 250 px",
    deviceDimensions: {
      desktop: { width: 1440, height: 250 },
      tablet: { width: 1024, height: 180 },
      mobile: { width: 408, height: 130 },
    },
    icon: FileText,
  },
  SMALL_ADVERTISEMENT_SPACE: {
    title: "Small Ad Space",
    subtitle: "Sidebar & inline card slots",
    detailTitle: "Small Ad Space",
    dimensions: "300 x 425 px",
    deviceDimensions: {
      desktop: { width: 300, height: 425 },
      tablet: { width: 240, height: 340 },
      mobile: { width: 160, height: 227 },
    },
    icon: Tag,
  },
};

export const deviceOptions = [
  { key: "desktop", label: "Desktop", icon: Monitor },
  { key: "tablet", label: "Tablet", icon: Tablet },
  { key: "mobile", label: "Mobile", icon: Smartphone },
];

export const formatCurrency = (value, currency = "BHD") =>
  `${currency} ${(Number(value) || 0).toFixed(3)}`;

const formatCtr = (clicks, views) => {
  const numericViews = Number(views || 0);
  if (numericViews <= 0) return "0.00%";
  return `${((Number(clicks || 0) / numericViews) * 100).toFixed(2)}%`;
};

const getDeviceDimensions = (config, device) =>
  config?.deviceDimensions?.[device] || config?.deviceDimensions?.desktop || null;

const getDimensionLabel = (config, device) => {
  const dimensions = getDeviceDimensions(config, device);

  if (!dimensions) {
    return config?.dimensions || "-";
  }

  return `${dimensions.width} x ${dimensions.height} px`;
};

export const formatDate = (value) => {
  if (!value) return "-";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
};

export const addDays = (dateValue, days) => {
  const date = dateValue ? new Date(dateValue) : new Date();
  date.setDate(date.getDate() + Number(days || 0));

  return date;
};

export const getAdTitle = (ad) =>
  ad?.name ||
  ad?.bundleSlotLabel ||
  ad?.bundleNameSnapshot ||
  categoryConfig[ad?.category]?.title ||
  "Advertisement";

export const getAdPlanLabel = (ad) => {
  if (ad?.bundleParentAdvertisement) {
    const slotLabel =
      ad.bundleSlotLabel ||
      categoryConfig[ad?.category]?.title ||
      ad?.categoryLabel ||
      "Advertisement";
    const slotCount = getBundleSlotPositionLabel(ad)
      ? ` (${getBundleSlotPositionLabel(ad)})`
      : "";

    return `${ad?.bundleNameSnapshot || "Promotion Bundle"} - ${slotLabel}${slotCount}`;
  }

  return ad?.packageType === "BUNDLE"
    ? ad?.bundleNameSnapshot || "Promotion Bundle"
    : categoryConfig[ad?.category]?.title || ad?.categoryLabel || "Advertisement Plan";
};

const isPaidBundleSlotDraft = (ad) =>
  ad?.status === "DRAFT" && ad?.bundleParentAdvertisement && ad?.paymentStatus === "PAID";

const getBundleParentKey = (ad) =>
  String(ad?.bundleParentAdvertisement?._id || ad?.bundleParentAdvertisement || "");

const getBundleSlotLabel = (ad) =>
  ad?.bundleSlotLabel ||
  categoryConfig[ad?.category]?.title ||
  ad?.categoryLabel ||
  "Advertisement";

const getBundleSlotPositionLabel = (ad) =>
  ad?.bundleSlotIndex && ad?.bundleSlotTotal
    ? `Slot ${ad.bundleSlotIndex} of ${ad.bundleSlotTotal}`
    : "";

const groupRemainingBundleDrafts = (ads = []) => {
  const groups = new Map();

  ads.filter(isPaidBundleSlotDraft).forEach((ad) => {
    const key = getBundleParentKey(ad) || ad._id;
    const group = groups.get(key) || {
      key,
      name: ad.bundleNameSnapshot || "Promotion Bundle",
      durationDays: ad.paidDurationDaysSnapshot || ad.durationDays || 0,
      slots: [],
    };

    group.slots.push(ad);
    groups.set(key, group);
  });

  return Array.from(groups.values()).map((group) => ({
    ...group,
    slots: group.slots.sort(
      (first, second) => Number(first.bundleSlotIndex || 0) - Number(second.bundleSlotIndex || 0),
    ),
  }));
};

export const getAdDurationLabel = (ad) => {
  const paidDays = Number(ad?.paidDurationDaysSnapshot || ad?.durationDays || 0);
  const freeDays = Number(ad?.freeAdditionalDaysSnapshot || 0);

  if (!paidDays) return "-";
  return freeDays > 0 ? `${paidDays} Days + ${freeDays} Days Free` : `${paidDays} Days`;
};

export const getStatusClass = (status) => {
  if (status === "DRAFT") return "bg-slate-100 text-slate-600";
  if (status === "ACTIVE") return "bg-emerald-100 text-emerald-600";
  if (status === "PENDING") return "bg-amber-100 text-amber-600";
  if (status === "REJECTED") return "bg-red-100 text-red-600";
  if (status === "EXPIRED") return "bg-slate-200 text-slate-600";
  return "bg-slate-100 text-slate-500";
};

export const getStatusLabel = (status) => {
  if (status === "DRAFT") return "Draft";
  if (status === "ACTIVE") return "Active";
  if (status === "PENDING") return "Pending";
  if (status === "REJECTED") return "Rejected";
  if (status === "INACTIVE") return "Ended";
  if (status === "EXPIRED") return "Ended";
  return status || "-";
};

export const getAdEndDate = (ad) => {
  if (ad?.endsAt) {
    return new Date(ad.endsAt);
  }

  if (ad?.startsAt && ad?.durationDays) {
    return addDays(ad.startsAt, ad.durationDays);
  }

  return null;
};

export const getAdProgress = (ad, currentTime) => {
  const startsAt = ad?.startsAt ? new Date(ad.startsAt).getTime() : Number.NaN;
  const endsAt = getAdEndDate(ad)?.getTime?.() ?? Number.NaN;

  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, ((currentTime - startsAt) / (endsAt - startsAt)) * 100),
  );
};

const StatCard = ({ icon: Icon, label, tone, value }) => (
  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:px-5 sm:py-5">
    <div className="flex items-center gap-3 sm:gap-4">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${tone}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xl font-semibold text-slate-950 sm:text-2xl">{value}</p>
        <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
      </div>
    </div>
  </div>
);

const ActiveAdRow = ({
  ad,
  currentTime,
  isSelected,
  onEditResubmit,
  onEnd,
  onRenew,
  onSelect,
  onViewReason,
}) => {
  const isDraft = ad.status === "DRAFT";
  const isRejected = ad.status === "REJECTED";
  const isExpired = ad.status === "EXPIRED";
  const endDate = getAdEndDate(ad);
  const progress = getAdProgress(ad, currentTime);
  const progressLabel = `${Math.round(progress)}%`;
  const isAwaitingApproval = ad.status === "PENDING" && !ad.startsAt;

  return (
    <button
      type="button"
      onClick={() => onSelect(ad)}
      className={`block w-full border-b border-slate-100 px-4 py-5 text-left transition last:border-b-0 hover:bg-slate-50 sm:px-6 sm:py-6 ${
        isSelected ? "bg-blue-50/60" : "bg-white"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="min-w-0 break-words text-base font-semibold text-slate-950 sm:truncate">{getAdTitle(ad)}</h3>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(ad.status)}`}>
              {getStatusLabel(ad.status)}
            </span>
            {ad?.filledByAdmin?.isFilled ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                Filled by admin
              </span>
            ) : null}
          </div>
          <p className="mt-4 text-sm font-medium text-slate-400">Plan</p>
          <p className="text-base font-semibold text-slate-900">
            {getAdPlanLabel(ad)}
          </p>
          {isDraft ? (
            <p className="mt-2 text-sm font-medium text-slate-400">
              Continue from step {ad.currentStep || 1} of 6
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:gap-4">
          {isDraft ? (
            <span className="inline-flex h-9 items-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white sm:px-5">
              Continue
            </span>
          ) : isRejected ? (
            <>
              <span
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation();
                  onViewReason(ad);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.stopPropagation();
                    onViewReason(ad);
                  }
                }}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-600 hover:bg-red-100 sm:px-5"
              >
                <Eye size={15} />
                View Reason
              </span>
              <span
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation();
                  onEditResubmit(ad);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.stopPropagation();
                    onEditResubmit(ad);
                  }
                }}
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 sm:px-5"
              >
                <Pencil size={15} />
                Edit & Resubmit
              </span>
            </>
          ) : isExpired ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                onRenew(ad);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.stopPropagation();
                  onRenew(ad);
                }
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 sm:px-5"
            >
              <RotateCcw size={15} />
              Renew
            </span>
          ) : ["ACTIVE", "PENDING"].includes(ad.status) ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => {
                event.stopPropagation();
                onEnd(ad);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.stopPropagation();
                  onEnd(ad);
                }
              }}
              className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:text-blue-600 sm:px-5"
            >
              {ad.status === "PENDING" ? "Cancel" : "End"}
            </span>
          ) : null}
          <MoreVertical size={18} className="text-slate-400 sm:h-5 sm:w-5" />
        </div>
      </div>

          {isDraft ? null : (
        <>
          {isRejected && ad.rejectionReason ? (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-red-500">Rejected reason</p>
              <p className="mt-1 text-sm font-semibold text-red-700">{ad.rejectionReason}</p>
            </div>
          ) : null}

        <>
          <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-semibold text-slate-500">
            <span>Views: {(ad.viewCount || 0).toLocaleString()}</span>
            <span>CTR: {formatCtr(ad.clickCount, ad.viewCount)}</span>
            <span>Call: {(ad.callClickCount || 0).toLocaleString()}</span>
            <span>WhatsApp: {(ad.whatsappClickCount || 0).toLocaleString()}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-[minmax(0,1fr)_40px_auto] sm:items-center sm:gap-4">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <span className="block h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-left text-xs font-semibold text-blue-600 sm:w-10 sm:text-right">{progressLabel}</span>
            <span className="text-left text-sm font-semibold text-slate-500 sm:min-w-[128px] sm:text-right">
              {isAwaitingApproval ? "Starts after approval" : `Ends ${formatDate(endDate)}`}
            </span>
          </div>
        </>
        </>
      )}
    </button>
  );
};

export const BrowserFrame = ({ children, dimension, widthClass = "" }) => (
  <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white ${widthClass}`}>
    <div className="flex h-11 items-center gap-2 border-b border-slate-100 bg-white px-3 sm:px-4">
      <span className="h-3 w-3 rounded-full bg-red-500" />
      <span className="h-3 w-3 rounded-full bg-amber-400" />
      <span className="h-3 w-3 rounded-full bg-emerald-400" />
      <span className="ml-1 h-7 min-w-0 flex-1 truncate rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400 sm:ml-3 sm:max-w-[270px] sm:px-4">
        gulfincart.com
      </span>
      <span className="hidden shrink-0 text-xs font-medium text-slate-300 sm:inline">{dimension}</span>
    </div>
    {children}
  </div>
);

export const AdvertisementCreative = ({ ad, device }) => {
  const imageUrl = ad?.creatives?.[device]?.url || ad?.creatives?.desktop?.url || "/images/car1.png";
  const config = categoryConfig[ad?.category] || categoryConfig.HOME_PAGE_BANNER;
  const dimensions = getDeviceDimensions(config, device);
  const previewClassByCategory = {
    HOME_PAGE_BANNER: "w-full max-w-[900px]",
    LISTING_BANNER: "w-full max-w-[900px]",
    SMALL_ADVERTISEMENT_SPACE: "aspect-[300/425] w-full max-w-[300px]",
  };

  return (
    <BrowserFrame dimension={`${deviceOptions.find((item) => item.key === device)?.label || "Desktop"} ${getDimensionLabel(config, device)}`}>
      <div className="bg-slate-50 p-3 sm:p-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-6">
          <div
            className={`relative mx-auto overflow-hidden rounded-xl bg-slate-100 ${
              previewClassByCategory[ad?.category] ||
              previewClassByCategory.HOME_PAGE_BANNER
            }`}
            style={
              dimensions?.width && dimensions?.height
                ? { aspectRatio: `${dimensions.width} / ${dimensions.height}` }
                : undefined
            }
          >
            <img src={imageUrl} alt={getAdTitle(ad)} className="h-full w-full object-contain" />
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
};

export const DetailRow = ({ label, value, valueClass = "" }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-start gap-4 border-b border-slate-100 py-3 text-sm last:border-b-0">
    <span className="text-slate-500">{label}</span>
    <span className={`break-words text-right font-semibold text-slate-900 ${valueClass}`}>{value || "-"}</span>
  </div>
);

export const Section = ({ action, children, title }) => (
  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
      <h2 className="font-semibold text-slate-950">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

export const DetailView = ({ ad, device, onDeviceChange, onDownloadInvoice }) => {
  const config = categoryConfig[ad?.category] || categoryConfig.HOME_PAGE_BANNER;
  const startDate = ad?.startsAt || null;
  const endDate = getAdEndDate(ad);
  const isAwaitingApproval = ad?.status === "PENDING" && !startDate;
  const startDateLabel = isAwaitingApproval ? "After admin approval" : formatDate(startDate);
  const endDateLabel = isAwaitingApproval ? "After admin approval" : formatDate(endDate);

  return (
    <div className="space-y-5">
      <Section
        title="Advertisement Preview"
        action={
          <div className="rounded-xl bg-slate-100 p-1 text-xs font-bold text-slate-500">
            {deviceOptions.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onDeviceChange(item.key)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 ${
                    device === item.key ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"
                  }`}
                >
                  <Icon size={13} />
                  {item.label}
                </button>
              );
            })}
          </div>
        }
      >
        <div className="p-3 sm:p-5">
          <AdvertisementCreative ad={ad} device={device} />
        </div>
      </Section>

      <Section title="Advertisement Details">
        <div className="grid gap-x-10 px-4 py-4 sm:px-5 sm:py-5 md:grid-cols-2">
          <div>
            <DetailRow label="Advertisement Name" value={ad?.name || "-"} />
            <DetailRow label="Ad ID" value={ad?.advertisementId || `#${ad?._id?.slice(-8) || "-"}`} />
            {ad?.filledByAdmin?.isFilled ? (
              <DetailRow label="Filled By" value="Admin" valueClass="text-amber-700" />
            ) : null}
          </div>
          <div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-start gap-4 border-b border-slate-100 py-3 text-sm">
              <span className="text-slate-500">Redirect URL</span>
              {ad?.redirectTo ? (
                <a
                  href={ad.redirectTo}
                  target="_blank"
                  rel="noreferrer"
                  className="max-w-[180px] break-all text-right font-semibold text-blue-600 hover:text-blue-700 sm:max-w-[280px] sm:truncate"
                >
                  {ad.redirectTo}
                </a>
              ) : (
                <span className="font-semibold text-slate-900">-</span>
              )}
            </div>
            <DetailRow label="Status" value={getStatusLabel(ad?.status)} />
          </div>
        </div>
      </Section>

      {ad?.status === "REJECTED" ? (
        <Section title="Review Notes">
          <div className="px-4 py-4 sm:px-5">
            <div className="rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-red-500">
                Rejection reason
              </p>
              <p className="mt-1 text-sm font-semibold leading-6 text-red-800">
                {ad.rejectionReason || "-"}
              </p>
              {ad.rejectionRemark ? (
                <>
                  <p className="mt-4 text-xs font-bold uppercase tracking-wide text-red-500">
                    Admin remark
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-6 text-red-800">
                    {ad.rejectionRemark}
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </Section>
      ) : null}

      <Section title="Advertisement Placement">
        <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2">
          {Object.entries(categoryConfig).map(([key, item]) => {
            const Icon = item.icon;
            const isActive = ad?.category === key;

            return (
              <div
                key={key}
              className={`flex items-start gap-3 rounded-xl border px-3 py-4 sm:items-center sm:gap-4 sm:px-4 ${
                  isActive ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${isActive ? "bg-blue-100" : "bg-slate-200"}`}>
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm font-medium text-slate-500">{item.subtitle}</p>
                </div>
                {isActive ? (
                  <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-[0px] text-blue-600 ring-4 ring-blue-100">
                    ✓
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </Section>

      <Section
        title="Advertisement Plan"
        action={<span className="rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-600">Premium</span>}
      >
        <div className="grid gap-x-10 px-5 py-5 md:grid-cols-2">
          <div>
            <DetailRow label="Plan Name" value={getAdPlanLabel(ad)} />
            <DetailRow label="Campaign Duration" value={getAdDurationLabel(ad)} />
            <DetailRow label="Start Date" value={startDateLabel} />
            <DetailRow label="Priority" value="Premium" />
            <DetailRow label="Payment Status" value={getStatusLabel(ad?.paymentStatus)} valueClass="text-emerald-600" />
          </div>
          <div>
            <DetailRow label="Dimensions" value={getDimensionLabel(config, device)} />
            <DetailRow label="End Date" value={endDateLabel} />
            <DetailRow label="Amount" value={formatCurrency(ad?.totalAmount || ad?.price, ad?.currency)} />
          </div>
        </div>
      </Section>

      <Section
        title="Payment Details"
        action={
          <button
            type="button"
            onClick={onDownloadInvoice}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600"
          >
            <Download size={15} />
            Download Invoice
          </button>
        }
      >
        <div className="grid gap-x-10 px-5 py-5 md:grid-cols-2" data-invoice-content>
          <div>
            <DetailRow label="Advertisement ID" value={ad?.advertisementId || `#${ad?._id?.slice(-8) || "-"}`} />
            <DetailRow label="Plan Purchased" value={getAdPlanLabel(ad)} />
            <DetailRow label="Payment Method" value="Visa ---- 4821" />
            <DetailRow label="Invoice Status" value={getStatusLabel(ad?.paymentStatus)} valueClass="text-emerald-600" />
          </div>
          <div>
            <DetailRow label="Invoice Number" value={`INV-${String(ad?._id || "000000").slice(-8).toUpperCase()}`} />
            <DetailRow label="Amount Paid" value={formatCurrency(ad?.totalAmount || ad?.price, ad?.currency)} />
            <DetailRow label="Transaction Date" value={formatDate(ad?.paidAt || ad?.createdAt)} />
            <DetailRow
              label={`${ad?.taxName || "VAT"} (${Number((ad?.vatRate || 0) * 100)}%)`}
              value={formatCurrency(ad?.vatAmount, ad?.currency)}
            />
          </div>
        </div>
      </Section>
    </div>
  );
};

const AdvertisementManagementContent = () => {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [advertisements, setAdvertisements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [draftToContinue, setDraftToContinue] = useState(null);
  const [renewalToCreate, setRenewalToCreate] = useState(null);
  const [wizardInitialStep, setWizardInitialStep] = useState(null);
  const [adComingSoonCountry, setAdComingSoonCountry] = useState("");
  const [isEnding, setIsEnding] = useState("");
  const [endCandidate, setEndCandidate] = useState(null);
  const [reasonCandidate, setReasonCandidate] = useState(null);
  const [currentTime] = useState(() => Date.now());
  const handledTapIdsRef = useRef(new Set());
  const handledCreateParamRef = useRef(false);
  const handledEditParamRef = useRef("");

  const loadAdvertisements = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await getMyAdvertisementsApi({ limit: 50 });
      const items = data.items || [];
      setAdvertisements(items);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to load advertisements",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    Promise.allSettled([getMyAdvertisementsApi({ limit: 50 })])
      .then(([adsResult]) => {
        if (!isActive) return;

        if (adsResult.status === "rejected") {
          throw adsResult.reason;
        }

        const items = adsResult.value.items || [];
        setAdvertisements(items);
      })
      .catch((error) => {
        if (!isActive) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to load advertisements",
        );
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const completeTapReturn = useCallback(
    async (tapId, fallbackAdvertisementId = "") => {
      if (!tapId) return;
      if (handledTapIdsRef.current.has(tapId)) return;

      handledTapIdsRef.current.add(tapId);

      try {
        setIsLoading(true);
        setErrorMessage("");

        const payment = await verifyTapAdvertisementPaymentApi(tapId);
        const data = await getMyAdvertisementsApi({ limit: 50 });
        const items = data.items || [];
        setAdvertisements(items);

        const advertisementId =
          payment.targetId ||
          payment.metadata?.advertisementObjectId ||
          fallbackAdvertisementId;
        const paidAd =
          items.find((item) => item._id === advertisementId) ||
          (advertisementId
            ? await getMyAdvertisementByIdApi(advertisementId)
            : null);

        if (payment.status === "CAPTURED" && paidAd) {
          clearPendingPaymentRedirect();
          setDraftToContinue({
            ...paidAd,
            currentStep: 6,
          });
          setWizardInitialStep(6);
          setIsWizardOpen(true);
        } else {
          setErrorMessage(
            payment.failureReason || "Payment was not completed successfully.",
          );
        }
      } catch (error) {
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to verify payment",
        );
      } finally {
        setIsLoading(false);
        router.replace(ROUTES.MY_ADVERTISEMENTS);
      }
    },
    [router],
  );

  useEffect(() => {
    const tapId = searchParams.get("tap_id");
    const advertisementId = searchParams.get("advertisementId") || "";

    if (!tapId) return;

    if (window.name === "gulfincart_secure_payment") {
      const payload = {
          type: "GULFINCART_TAP_AD_PAYMENT_RETURN",
          tapId,
          createdAt: Date.now(),
      };

      localStorage.setItem(
        "gulfincart:tap-ad-payment-return",
        JSON.stringify(payload),
      );

      try {
        const channel = new BroadcastChannel("gulfincart-payments");
        channel.postMessage(payload);
        channel.close();
      } catch {
        // localStorage event is the compatibility fallback.
      }

      window.close();
      return;
    }

    const timer = window.setTimeout(() => {
      completeTapReturn(tapId, advertisementId);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [completeTapReturn, searchParams]);

  useEffect(() => {
    const handlePaymentPayload = (payload) => {
      if (payload?.type !== "GULFINCART_TAP_AD_PAYMENT_RETURN") return;

      completeTapReturn(payload.tapId);
    };

    const handleStorage = (event) => {
      if (event.key !== "gulfincart:tap-ad-payment-return" || !event.newValue) {
        return;
      }

      try {
        handlePaymentPayload(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed localStorage messages.
      }
    };

    let channel = null;

    try {
      channel = new BroadcastChannel("gulfincart-payments");
      channel.onmessage = (event) => handlePaymentPayload(event.data);
    } catch {
      channel = null;
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      channel?.close?.();
    };
  }, [completeTapReturn]);

  const stats = useMemo(() => {
    const active = advertisements.filter((ad) => ad.status === "ACTIVE");
    const drafts = advertisements.filter(
      (ad) => ad.status === "DRAFT" && !isPaidBundleSlotDraft(ad),
    );
    const views = advertisements.reduce((sum, ad) => sum + Number(ad.viewCount || 0), 0);
    const spent = advertisements
      .filter((ad) => ad.status !== "DRAFT")
      .reduce((sum, ad) => sum + Number(ad.totalAmount || ad.price || 0), 0);

    return { active: active.length, drafts: drafts.length, views, spent };
  }, [advertisements]);

  const remainingBundleGroups = useMemo(
    () => groupRemainingBundleDrafts(advertisements),
    [advertisements],
  );

  const visibleAdvertisements = useMemo(
    () => advertisements.filter((ad) => !isPaidBundleSlotDraft(ad)),
    [advertisements],
  );

  const openAdvertisementWizard = useCallback(async ({ draft = null, initialStep = null, renewal = null } = {}) => {
    try {
      const subscriptions = await getAdvertisementSubscriptionsApi();
      const subscriptionItems = Array.isArray(subscriptions) ? subscriptions : [];
      const isComingSoon =
        subscriptionItems.length > 0 &&
        subscriptionItems.every((subscription) => subscription.isSelectable === false);

      if (isComingSoon) {
        setAdComingSoonCountry(subscriptionItems[0]?.countryName || "your country");
        setDraftToContinue(null);
        setRenewalToCreate(null);
        setWizardInitialStep(null);
        setIsWizardOpen(false);
        return;
      }

      setAdComingSoonCountry("");
      setDraftToContinue(draft);
      setRenewalToCreate(renewal);
      setWizardInitialStep(initialStep);
      setIsWizardOpen(true);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to load advertisement plans",
      );
    }
  }, []);

  useEffect(() => {
    if (searchParams.get("create") !== "1" || handledCreateParamRef.current) {
      return;
    }

    handledCreateParamRef.current = true;
    openAdvertisementWizard({ initialStep: 1 });
    router.replace(ROUTES.MY_ADVERTISEMENTS, { scroll: false });
  }, [openAdvertisementWizard, router, searchParams]);

  useEffect(() => {
    const editId = searchParams.get("edit") || "";

    if (!editId || handledEditParamRef.current === editId) {
      return;
    }

    let isActive = true;
    handledEditParamRef.current = editId;

    const openDraftFromQuery = async () => {
      try {
        const existingDraft = advertisements.find((ad) => ad._id === editId);
        const draft = existingDraft || (await getMyAdvertisementByIdApi(editId));

        if (!isActive || !draft?._id) return;

        await openAdvertisementWizard({
          draft,
          initialStep: draft.currentStep || 2,
        });
      } catch (error) {
        if (!isActive) return;
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to open advertisement draft",
        );
      } finally {
        if (isActive) {
          router.replace(ROUTES.MY_ADVERTISEMENTS, { scroll: false });
        }
      }
    };

    openDraftFromQuery();

    return () => {
      isActive = false;
    };
  }, [advertisements, openAdvertisementWizard, router, searchParams]);

  const handleSelect = async (ad) => {
    if (ad.status === "DRAFT") {
      await openAdvertisementWizard({ draft: ad });
      return;
    }

    router.push(ROUTES.MY_ADVERTISEMENT_DETAIL(ad._id));
  };

  const handleRenew = async (ad) => {
    await openAdvertisementWizard({ renewal: ad, initialStep: 1 });
  };

  const handleEditResubmit = async (ad) => {
    await openAdvertisementWizard({ draft: ad, initialStep: 1 });
  };

  const confirmEndAdvertisement = async () => {
    const ad = endCandidate;
    if (!ad?._id || isEnding) return;

    try {
      setIsEnding(ad._id);
      const updated = await endMyAdvertisementApi(ad._id);
      setAdvertisements((items) =>
        items.map((item) => (item._id === updated._id ? updated : item)),
      );
      setEndCandidate(null);
    } finally {
      setIsEnding("");
    }
  };

  const handleWizardClose = () => {
    setIsWizardOpen(false);
    setDraftToContinue(null);
    setRenewalToCreate(null);
    setWizardInitialStep(null);
    loadAdvertisements();
  };

  return (
    <>
          <div className="mb-5 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold leading-tight text-slate-950 sm:text-2xl">Advertisement Management</h1>
              <p className="mt-1 text-sm font-medium text-slate-500 sm:text-base">
                Manage your campaigns
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAdvertisementWizard()}
              className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 sm:w-auto"
            >
              <Plus size={20} />
              Create Ad
            </button>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center font-semibold text-slate-400">
              Loading advertisements...
            </div>
          ) : errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-600">
              {errorMessage}
            </div>
          ) : advertisements.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-16 text-center sm:py-20">
              <p className="text-xl font-semibold text-slate-950">No advertisements yet</p>
              <p className="mt-2 text-sm font-medium text-slate-500">Create your first campaign to see it here.</p>
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-8">
              <div className="grid gap-3 sm:grid-cols-3 sm:gap-5">
                <StatCard icon={Megaphone} label="Active Campaigns" tone="bg-blue-50 text-blue-600" value={stats.active} />
                <StatCard icon={FileText} label="Drafts" tone="bg-slate-100 text-slate-600" value={stats.drafts} />
                <StatCard icon={Wallet} label="Total Spent" tone="bg-amber-50 text-amber-600" value={formatCurrency(stats.spent).replace(".000", "")} />
              </div>

              {remainingBundleGroups.length ? (
                <div className="space-y-3">
                  {remainingBundleGroups.map((group) => (
                    <div
                      key={group.key}
                      className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 sm:px-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-amber-900">
                            {group.name}: {group.slots.length} paid advertisement slot{group.slots.length === 1 ? "" : "s"} remaining
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {group.slots.map((slot) => (
                              <span
                                key={slot._id}
                                className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs font-semibold text-amber-800"
                              >
                                {getBundleSlotLabel(slot)}
                                {getBundleSlotPositionLabel(slot)
                                  ? ` - ${getBundleSlotPositionLabel(slot)}`
                                  : ""}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openAdvertisementWizard({
                              draft: group.slots[0],
                              initialStep: group.slots[0]?.currentStep || 2,
                            })
                          }
                          className="h-10 shrink-0 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"
                        >
                          Complete It
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-8 sm:py-5">
                  <h2 className="text-base font-semibold text-slate-950 sm:text-lg">My Ads</h2>
                </div>
                {visibleAdvertisements.map((ad) => (
                  <ActiveAdRow
                    key={ad._id}
                    ad={ad}
                    currentTime={currentTime}
                    isSelected={false}
                    onEnd={setEndCandidate}
                    onEditResubmit={handleEditResubmit}
                    onRenew={handleRenew}
                    onSelect={handleSelect}
                    onViewReason={setReasonCandidate}
                  />
                ))}
              </section>

            </div>
          )}
      {isWizardOpen ? (
        <AdCreationWizard
          draftAdvertisement={draftToContinue}
          initialStep={wizardInitialStep}
          renewalAdvertisement={renewalToCreate}
          user={user}
          onClose={handleWizardClose}
        />
      ) : null}
      {adComingSoonCountry ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="relative w-full max-w-2xl">
            <button
              type="button"
              onClick={() => setAdComingSoonCountry("")}
              className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-slate-900"
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <CountryComingSoonPanel
              compact
              title="Advertisement"
              countryName={adComingSoonCountry}
              description="Advertisement campaigns are not active for your registered country yet. You can continue using available free listing options for now."
              backHref=""
            />
          </div>
        </div>
      ) : null}
      {endCandidate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-black text-slate-950">
              End this advertisement?
            </h2>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
              Are you sure you want to end this advertisement? Once ended, it
              will no longer be displayed to users.
            </p>
            <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setEndCandidate(null)}
                disabled={Boolean(isEnding)}
                className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmEndAdvertisement}
                disabled={Boolean(isEnding)}
                className="h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isEnding ? "Ending..." : "End Advertisement"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {reasonCandidate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-black text-slate-950">Rejection Reason</h2>
            <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-red-500">Reason</p>
              <p className="mt-1 text-sm font-semibold leading-6 text-red-800">
                {reasonCandidate.rejectionReason || "-"}
              </p>
              {reasonCandidate.rejectionRemark ? (
                <>
                  <p className="mt-4 text-xs font-bold uppercase tracking-wide text-red-500">Admin remark</p>
                  <p className="mt-1 text-sm font-semibold leading-6 text-red-800">
                    {reasonCandidate.rejectionRemark}
                  </p>
                </>
              ) : null}
            </div>
            <div className="mt-6 flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setReasonCandidate(null)}
                className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const ad = reasonCandidate;
                  setReasonCandidate(null);
                  handleEditResubmit(ad);
                }}
                className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Edit & Resubmit
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default function MyAdvertisementsPage() {
  return (
    <ApprovedDealerRedirectGuard
      allowExpiredDealerAccess
      allowBundleAdvertisementEdit
      dealerPath="/advertisements"
    >
      <AdvertisementManagementContent />
    </ApprovedDealerRedirectGuard>
  );
}
