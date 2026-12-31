"use client";


import Image from "next/image";
import { BadgeCheck, Building2, MapPin, Star } from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";

// Dummy data (static preview card)
const DEALER_NAME = "Gulf Commercial Vehicles";

const DealerProfileCard = () => {
  const { st } = useLanguage();

  return (
    <article className="flex w-full max-w-[320px] flex-col overflow-hidden rounded-2xl border border-[#e6ebf3] bg-white text-start shadow-sm">
      {/* Cover */}
      <p
        className="relative block aspect-[1.45] shrink-0 overflow-hidden bg-slate-100"
        aria-label={`${st("View Dealer")} ${st(DEALER_NAME)}`}
      >
        <Image
          src="/images/car2.png"
          alt={st("Dealer")}
          fill
          sizes="(max-width: 1024px) 78vw, 320px"
          className="object-cover"
        />
        <span className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/60 to-transparent" />

        <span className="absolute bottom-3 left-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white text-sm font-black text-[#2454ef] shadow-sm">
          GC
        </span>
      </p>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="flex min-w-0 items-start gap-1.5 text-sm font-black leading-5 text-[#2454ef] sm:text-[15px]">
          <p
            className="line-clamp-2 min-w-0 break-words hover:underline"
          >
            {st(DEALER_NAME)}
          </p>
          <BadgeCheck
            size={18}
            fill="#22c55e"
            stroke="#ffffff"
            strokeWidth={2}
            className="mt-0.5 shrink-0"
          />
        </h3>

        <p className="mt-1 line-clamp-1 text-xs font-bold text-slate-700">
          {st("New and Used Cars")}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-bold leading-none text-amber-600">
            <Star size={12} fill="currentColor" />
            4.8 (126)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1 text-[11px] font-bold leading-none text-slate-500">
            <Building2 size={12} />
            189 {st("Inventory")}
          </span>
        </div>

        <div className="mt-auto pt-3">
          <p className="mb-2 text-[11px] font-bold text-slate-400">
            {st("Estd.")} 2003
          </p>

          <p className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{st("Riyadh, UAE")}</span>
          </p>

          <p
            className="mt-4 flex h-9 w-full items-center justify-center rounded-lg bg-[#2454ef] px-3 text-xs font-black text-white transition hover:bg-blue-700 sm:h-10 sm:text-sm"
          >
            {st("View Dealer")}
          </p>
        </div>
      </div>
    </article>
  );
};

export default DealerProfileCard;