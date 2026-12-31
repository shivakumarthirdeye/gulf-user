"use client";

import Image from "next/image";
import { BadgeCheck, Clock3, Eye, Heart, Star } from "lucide-react";

import {
  formatServicePrice,
  getServiceCountryCurrency,
} from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";

// Dummy data (static preview card)
const META = ["2023", "Diesel", "6533 km", "Automatic"];

const VehicleCard = () => {
  const { st } = useLanguage();
  const { selectedCountry } = useLocation();
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);

  return (
    <article className="flex w-full max-w-[320px] flex-col overflow-hidden rounded-2xl border border-[#e6ebf3] bg-white text-start shadow-sm">
      {/* Image */}
      <div className="relative aspect-[1.45] shrink-0 overflow-hidden bg-slate-100">
        <Image
          src="/images/car1.png"
          alt="2023 BMW 530i M Sport"
          fill
          sizes="(max-width: 1024px) 78vw, 320px"
          className="object-cover"
        />

        <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#e88200] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
          <Star className="h-3 w-3" fill="currentColor" />
          {st("Featured")}
        </span>

        <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-950/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Eye className="h-[13px] w-[13px]" />
          1,205
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3">
        <div className="flex-1">
          {/* Price + date */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[18px] font-extrabold leading-tight text-[#202124]">
                {formatServicePrice(285000, { currency: selectedCurrency })}
              </p>
              <p className="truncate text-[11px] font-semibold leading-4 text-[#5f6368]">
                {st("Negotiable")}
              </p>
            </div>

            <p className="flex shrink-0 items-center gap-1 pt-0.5 text-[11px] font-semibold text-[#a0a2a7]">
              <Clock3 size={13} />
              {st("Today")}
            </p>
          </div>

          {/* Title */}
          <p
            className="mt-2 line-clamp-2 block min-h-8 break-words text-sm font-bold leading-4 text-[#2454ef] hover:text-blue-700"
          >
            2023 BMW 530i M Sport
          </p>

          {/* Meta pills */}
          <div className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-hidden">
            {META.map((item) => (
              <span
                key={item}
                title={st(item)}
                className="inline-block min-w-0 max-w-[40%] shrink truncate whitespace-nowrap rounded-full bg-[#f5f5f6] px-1.5 py-1 text-[11px] font-semibold text-[#9fa1a5]"
              >
                {st(item)}
              </span>
            ))}
          </div>

          {/* Location */}
          <p className="mt-2 truncate text-xs font-semibold text-[#9fa1a5]">
            {st("Riyadh , UAE")}
          </p>

          {/* Seller */}
          <p className="mt-2 flex min-w-0 items-center gap-1.5 text-xs font-bold text-[#202124]">
            <span className="truncate">{st("Desert Agri Equipment")}</span>
            <BadgeCheck
              size={18}
              fill="#22c55e"
              stroke="#ffffff"
              strokeWidth={2}
              className="shrink-0"
            />
          </p>
        </div>

        {/* CTA */}
        <div className="mt-auto flex w-full items-center gap-2 pt-3">
          <p
            
            className="inline-flex h-9 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#2454ef] px-4 text-sm font-bold leading-none text-white transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <span className="truncate whitespace-nowrap">{st("View Details")}</span>
          </p>

          <button
            type="button"
            disabled
            aria-label={st("Save")}
            className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f7f7f8] text-[#2454ef] transition hover:bg-blue-50"
          >
            <Heart size={18} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default VehicleCard;