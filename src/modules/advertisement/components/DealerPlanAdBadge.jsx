"use client";

import { Crown, Star, Trophy } from "lucide-react";
import { GoTrophy } from "react-icons/go";
import { useLanguage } from "@/context/LanguageContext";

const BADGE_CONFIG = {
  pro: {
    label: "Pro Dealer",
    shortLabel: "Pro",
    Icon: Star,
    // Grey / Navy
    bgClassName:
      "bg-gradient-to-br from-[#64748b] via-[#475569] to-[#334155] shadow-[0_6px_16px_rgba(51,65,85,0.45)]",
  },
  prestige: {
    label: "Prestige Dealer",
    shortLabel: "Prestige",
    Icon: GoTrophy,
    // Blue
    bgClassName:
      "bg-gradient-to-br from-[#3b82f6] via-[#1d5bf0] to-[#0b3fd6] shadow-[0_6px_16px_rgba(29,91,240,0.45)]",
  },
  premium: {
    label: "Premium Dealer",
    shortLabel: "Premium",
    Icon: Crown,
    // Orange / Gold
    bgClassName:
      "bg-gradient-to-br from-[#ffb020] via-[#ff9a0a] to-[#f27f00] shadow-[0_6px_16px_rgba(242,127,0,0.45)]",
  },
};

const getBadgeConfig = (badge) => {
  const tier = String(badge?.tier || "").trim().toLowerCase();

  return BADGE_CONFIG[tier] || null;
};

export default function DealerPlanAdBadge({
  badge,
  className = "",
  showLabel = false, // false = sirf icon | true = hamesha pill | "desktop" = lg+ pe hi pill
}) {
  const { st } = useLanguage();
  const config = getBadgeConfig(badge);

  if (!config) return null;

  const { Icon } = config;
  const title = st(badge?.planName || config.label);

  const shapeClass =
    showLabel === true
      ? "gap-1.5 px-3"
      : showLabel === "desktop"
        ? "w-8 sm:w-9 lg:w-auto lg:gap-1.5 lg:px-3"
        : "w-8 sm:w-9";

  const labelClass =
    showLabel === true ? "inline" : showLabel === "desktop" ? "hidden lg:inline" : "hidden";

  return (
    <span
      className={`pointer-events-none absolute right-2 top-2 z-20 inline-flex ${className}`}
      aria-label={st(config.label)}
      title={title}
    >
      <span
        className={`relative inline-flex h-8 items-center justify-center overflow-hidden rounded-full text-white ring-2 ring-white/90 sm:h-9 ${shapeClass} ${config.bgClassName}`}
      >
        {/* glossy shine */}
        <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent" />

        <Icon
          strokeWidth={2}
          fill="currentColor"
          className="relative h-[18px] w-[18px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)] sm:h-5 sm:w-5"
        />

        <span
          className={`relative text-[12px] font-bold leading-none tracking-tight sm:text-[13px] ${labelClass}`}
        >
          {st(config.shortLabel)}
        </span>
      </span>
      <span className="sr-only">{title}</span>
    </span>
  );
}
