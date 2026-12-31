"use client";

// src/modules/dealer/components/steps/ReviewStep.jsx
import { useMemo } from "react";
import {
  Crown,
  Trophy,
  Star,
  BadgeCheck,
  Check,
  Globe,
  Phone,
  MessageCircle,
  Mail,
  Clock,
  MapPin,
  ExternalLink,
  Tag,
  TrendingUp,
  Calendar,
  Eye,
} from "lucide-react";
import { StepHeading } from "../shared/FormFields";
import { getSelectedPlanFeatures } from "../../utils/dealerPlanFeatures";
import { GoTrophy } from "react-icons/go";

/*
|--------------------------------------------------------------------------
| Tier theme config
|--------------------------------------------------------------------------
| Keyed by normalized plan tier. Drives the cover banner color and the
| dealer badge (icon + label + pill color) shown in the mock showroom
| preview below. getTierKey() maps whatever plan name comes back from
| PlanStep.jsx (e.g. "Pro Page", "Prestige", "Premium Showcase") down to
| one of these three keys.
|--------------------------------------------------------------------------
*/
const TIER_THEMES = {
  pro: {
    // FIX: lightened the base gradient's start/end stops (was
    // #334155 -> #0f172a -> #020617, which read too dark/flat vs the
    // approved reference). Now #4c5d75 -> #1e293b -> #0f172a — a lighter
    // steel-blue at the top-left fading into the same dark navy family,
    // matching the reference more closely. The diagonal highlight sheen
    // layer (first gradient in the stack) is untouched.
    bannerClass:
      "bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.07)_50%,transparent_65%),linear-gradient(135deg,#4c5d75,#1e293b_60%,#0f172a)]",
    badgeIcon: Star,
    badgeLabel: "Pro Dealer",
    // Flat light-grey pill, no border — matches the approved reference
    // for the "Pro Dealer" badge wherever it appears (banner and header
    // row both use this same style now).
    bannerBadgeClass: "bg-slate-200 text-slate-900",
    bannerIconClass: "fill-slate-900",
    // Header-row badge matches the banner badge's light pill style —
    // flat light-grey background, no border, dark navy text/icon — per
    // the approved reference design.
    headerBadgeClass: "bg-slate-200 text-slate-900",
    headerIconClass: "fill-slate-900",
    logoBorderClass: "border-slate-900",
    verifiedIconBg: null,
    showSocialIcons: false,
  },
  prestige: {
    bannerClass: "bg-blue-600",
    badgeIcon: GoTrophy,
    badgeLabel: "Prestige Dealer",
    bannerBadgeClass: "border-2 border-blue-600 bg-white text-blue-600",
    bannerIconClass: "fill-blue-600",
    headerBadgeClass: "bg-blue-600 text-white",
    headerIconClass: "fill-white",
    logoBorderClass: "border-blue-600",
    verifiedIconBg: null,
    showSocialIcons: false,
  },
  premium: {
    bannerClass: "bg-gradient-to-br from-orange-600 via-orange-500 to-orange-400",
    badgeIcon: Crown,
    badgeLabel: "Premium Dealer",
    bannerBadgeClass:
      "border-2 border-white/70 bg-orange-500 text-white shadow-sm",
    bannerIconClass: "fill-white",
    headerBadgeClass: "bg-orange-600 text-white shadow-sm",
    headerIconClass: "fill-white",
    logoBorderClass: "border-orange-400",
    verifiedIconBg: "bg-orange-500",
    showSocialIcons: true,
  },
};

// lucide-react doesn't ship brand marks (Instagram/LinkedIn were removed —
// same issue that broke the build earlier), so these are small hand-rolled
// SVGs approximating each brand's icon/colors for the social row.
function InstagramIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="reviewStepIgGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FEE140" />
          <stop offset="30%" stopColor="#F97316" />
          <stop offset="65%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#reviewStepIgGrad)" />
      <rect
        x="6.5"
        y="6.5"
        width="11"
        height="11"
        rx="3.5"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3.2" fill="none" stroke="white" strokeWidth="1.6" />
      <circle cx="16.6" cy="7.4" r="1" fill="white" />
    </svg>
  );
}

function LinkedinIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
      <rect x="4.8" y="9.5" width="2.4" height="8.5" fill="white" />
      <circle cx="6" cy="6.3" r="1.5" fill="white" />
      <path
        d="M9.6 9.5H11.9V10.7H11.95C12.28 10.06 13.08 9.4 14.29 9.4C16.83 9.4 17.3 11.03 17.3 13.15V18H14.9V13.62C14.9 12.66 14.88 11.43 13.55 11.43C12.2 11.43 12 12.47 12 13.55V18H9.6V9.5Z"
        fill="white"
      />
    </svg>
  );
}

function getTierKey(planName = "") {
  const clean = planName.toLowerCase();
  if (clean.includes("premium")) return "premium";
  if (clean.includes("prestige")) return "prestige";
  return "pro";
}

const buildColorTheme = (theme, color) => {
  if (!color) return theme;

  return {
    ...theme,
    bannerClass: "",
    bannerStyle: {
      background: `linear-gradient(135deg, ${color}, ${color}cc)`,
    },
    headerBadgeClass: "text-white shadow-sm",
    headerBadgeStyle: { backgroundColor: color },
    bannerBadgeClass: "border-2 bg-white",
    bannerBadgeStyle: { borderColor: color, color },
    logoBorderStyle: { borderColor: color },
    verifiedIconStyle: { backgroundColor: color },
  };
};

// Icon + wrapper styling for the three stat cards (Active Listings, Total
// Views, Established Year). Same across all tiers — only the numbers change.
const STAT_ICON_WRAP_CLASS =
  "mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600";

// Same day ordering/labels used in PreviewStep.jsx, kept local here so this
// file doesn't depend on PreviewStep's internals. If you'd rather share one
// implementation, export these from a shared module and import in both places.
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

function buildHoursSummary(hours) {
  if (!Array.isArray(hours)) return [];

  const byDay = Object.fromEntries(hours.map((item) => [item.day, item]));

  return DAY_ORDER.map((day) => byDay[day])
    .filter(Boolean)
    .map((item) => ({
      label: DAY_LABELS[item.day] || item.day,
      value: !item.open
        ? "Closed"
        : item.open24Hours
        ? "Open 24 Hours"
        : `${item.opens || "--:--"} – ${item.closes || "--:--"}`,
    }));
}

function ShowroomPreviewMock({ draft, plans, theme, BadgeIcon }) {
  const business = draft?.business || {};
  const planFeatures = getSelectedPlanFeatures(draft, plans);
  const canShowWebsite = planFeatures.websiteLink;
  const canShowSocialMedia = planFeatures.socialMediaLinks;
  const vehicleCategories = Array.isArray(business.vehicleCategories)
    ? business.vehicleCategories
    : [];
  const vehicleBrands = Array.isArray(business.vehicleBrands)
    ? business.vehicleBrands
    : [];
  const location = draft?.location || {};
  // The uploaded logo lives on draft.branding (see BrandingStep.jsx),
  // not on draft.business — business.logoUrl is never actually set
  // anywhere, which is why the logo wasn't showing up here. Same
  // preview-first-then-persisted-url fallback BrandingStep uses, so a
  // freshly uploaded logo (still just a local blob preview) shows up
  // immediately here too, not only after it's finished saving.
  const branding = draft?.branding || {};
  const logoDisplay = branding.logoPreview || branding.logoUrl || "";
  // `stats` is live/computed platform data (listings count, view totals),
  // not something the user fills in during onboarding — it won't exist on
  // the draft yet. These fall back to "0" until that's wired up server-side.
  const stats = draft?.stats || {};

  const hoursSummary = useMemo(() => buildHoursSummary(draft?.hours), [draft?.hours]);

  return (
    <div className="rounded-2xl border border-slate-200 shadow-sm">
      {/* Mock top nav, matching the GulfInCart storefront chrome */}
      <div className="flex items-center justify-between rounded-t-2xl bg-slate-950 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-6 w-6 rounded bg-blue-600" />
          <span className="text-sm font-semibold text-white">GulfInCart</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
            Saved
          </span>
          <span className="rounded-md bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
            Sign in
          </span>
        </div>
      </div>

      {/* Cover banner — color + badge driven by the selected plan tier.
          overflow-hidden lives here (not on the outer card) so the logo
          below can overlap this seam without being clipped by the outer
          card's corner radius.
          FIX: explicit z-0 alongside the logo avatar's z-10 below — this
          div is `relative` (positioned), and without an explicit lower
          stack order than the logo it paints over the logo avatar
          wherever the two overlap, hiding its top half regardless of DOM
          order. */}
      <div
        className={`relative z-0 flex h-40 flex-col items-center justify-center gap-2 overflow-hidden ${theme.bannerClass}`}
        style={theme.bannerStyle}
      >
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${theme.bannerBadgeClass}`}
          style={theme.bannerBadgeStyle}
        >
          <BadgeIcon size={13} className={theme.bannerIconClass} />
          {theme.badgeLabel}
        </span>
        <p className="text-lg font-bold text-white">
          {business.name || "Your Business Name"}
        </p>
        <p className="text-sm text-white/70">
          {[business.category, location.area || location.city || "Location"]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <div className="rounded-b-2xl px-5 pb-5">
        {/* Business header row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            {/*
              FIX: added `relative z-10` so this avatar is a positioned
              element with a higher stack order than the cover banner
              above. Without `relative`, this div was `static`, and
              static elements always paint BELOW positioned elements (the
              cover banner), no matter which one comes first in the DOM —
              that's what was hiding the top half of the logo.
            */}
            <div
              className={`-mt-10 relative z-10 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 bg-slate-100 shadow ${theme.logoBorderClass}`}
              style={theme.logoBorderStyle}
            >
              {logoDisplay ? (
                <img
                  src={logoDisplay}
                  alt="Business logo"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-bold text-slate-400">
                  {business.name?.charAt(0) || "?"}
                </span>
              )}
            </div>

            <div className="mt-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-bold text-slate-900">
                  {business.name || "Your Business Name"}
                </p>
                {theme.verifiedIconBg ? (
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-white ${theme.verifiedIconBg}`}
                    style={theme.verifiedIconStyle}
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                ) : (
                  <BadgeCheck size={16} className="text-emerald-500" />
                )}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${theme.headerBadgeClass}`}
                  style={theme.headerBadgeStyle}
                >
                  <BadgeIcon size={12} className={theme.headerIconClass} />
                  {theme.badgeLabel}
                </span>
              </div>
              <p className="text-sm text-slate-500">
                {location.area || location.city || "Location"}
                {location.country ? `, ${location.country}` : ""}
              </p>
            </div>
          </div>

          {canShowSocialMedia && theme.showSocialIcons && (
            <div className="flex items-center gap-2">
              <InstagramIcon size={22} />
              <LinkedinIcon size={22} />
              <Globe size={20} className="text-slate-700" />
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-slate-100 py-4">
            <div className={STAT_ICON_WRAP_CLASS}>
              <Tag size={15} />
            </div>
            <p className="text-xl font-bold text-blue-600">
              {stats.activeListings ?? "0"}
            </p>
            <p className="text-xs text-slate-500">Active Listings</p>
          </div>
          <div className="rounded-xl border border-slate-100 py-4">
            <div className={STAT_ICON_WRAP_CLASS}>
              <Eye size={15} />
            </div>
            <p className="text-xl font-bold text-blue-600">
              {stats.totalViews ?? "0"}
            </p>
            <p className="text-xs text-slate-500">Total Views</p>
          </div>
          <div className="rounded-xl border border-slate-100 py-4">
            <div className={STAT_ICON_WRAP_CLASS}>
              <Calendar size={15} />
            </div>
            <p className="text-xl font-bold text-blue-600">
              {business.establishedYear ?? "—"}
            </p>
            <p className="text-xs text-slate-500">Est. Year</p>
          </div>
        </div>

        {/* About */}
        <div className="mt-4 rounded-xl border border-slate-100 p-4">
          <h4 className="mb-2 text-sm font-bold text-slate-900">
            About the Business
          </h4>
          <p className="text-sm text-slate-600">
            {business.description ||
              "Add a business description to showcase your dealership."}
          </p>
          {canShowWebsite && business.website && (
            <a
              href={business.website}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600"
            >
              <Globe size={13} /> Visit Website
            </a>
          )}
          {(vehicleCategories.length > 0 || vehicleBrands.length > 0) && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {vehicleCategories.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Vehicle Categories
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {vehicleCategories.join(", ")}
                  </p>
                </div>
              )}
              {vehicleBrands.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Vehicle Brands
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {vehicleBrands.join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Contact + Map + Hours + Location — 2 columns x 2 rows */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-100 p-4">
              <p className="mb-3 text-xs font-bold uppercase text-slate-400">
                Contact Seller
              </p>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <span className="flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800">
                    <Phone size={15} /> {business.phone || "—"}
                  </span>
                  <span className="flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800">
                    <MessageCircle size={15} /> {business.phone || "—"}
                  </span>
                </div>
                <span className="flex items-center justify-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800">
                  <Mail size={15} /> {business.email || "—"}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 p-4">
              <p className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Clock size={14} /> Working Hours
              </p>
              {hoursSummary.length > 0 ? (
                <div className="space-y-1.5 text-sm text-slate-600">
                  {hoursSummary.map((row) => (
                    <div key={row.label} className="flex justify-between">
                      <span>{row.label}</span>
                      <span>{row.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No hours set yet</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-100">
              <div className="flex h-24 items-center justify-center bg-emerald-50">
                <MapPin className="text-blue-600" size={26} />
              </div>
              <p className="flex items-center justify-between px-3 py-2 text-xs text-slate-500">
                {location.area || location.city || "Location"}
                <a
                  href="#"
                  className="flex items-center gap-1 font-semibold text-blue-600"
                >
                  <ExternalLink size={11} /> Directions
                </a>
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 p-4">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <MapPin size={14} /> Location
              </p>
              <p className="text-sm font-semibold text-slate-800">
                {location.label || "Main Showroom"}
              </p>
              <p className="text-sm text-slate-500">
                {[location.address, location.city, location.state]
                  .filter(Boolean)
                  .join(", ") || "Address not set"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReviewStep({ draft, plans = [] }) {
  const tierKey = getTierKey(draft?.plan?.name);
  const theme = buildColorTheme(TIER_THEMES[tierKey], draft?.plan?.themeColor);
  const BadgeIcon = theme.badgeIcon;

  return (
    <div className="p-4 sm:p-6">
      <div>
        <StepHeading
          title="Review Your Business Showroom"
          description="Everything looks good? Review your information before completing your purchase."
        />

        <ShowroomPreviewMock draft={draft} plans={plans} theme={theme} BadgeIcon={BadgeIcon} />
      </div>
    </div>
  );
}
