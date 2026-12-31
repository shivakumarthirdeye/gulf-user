"use client";

import Link from "next/link";
import { ArrowLeft, Bell, Clock3 } from "lucide-react";

const CountryComingSoonPanel = ({
  title,
  countryName = "your country",
  description,
  backHref = "/",
  backLabel = "Go Back",
  compact = false,
}) => {
  return (
    <div className={compact ? "rounded-2xl border border-amber-200 bg-amber-50 p-5" : "min-h-[70vh] bg-slate-50 px-4 py-10 sm:px-6"}>
      <section
        className={
          compact
            ? "mx-auto max-w-xl text-center"
            : "mx-auto flex max-w-2xl flex-col items-center rounded-[22px] border border-slate-200 bg-white px-6 py-10 text-center shadow-sm sm:px-10"
        }
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
          <Clock3 size={28} />
        </span>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-amber-700">
          <Bell size={14} />
          Coming Soon
        </p>
        <h1 className={compact ? "mt-3 text-xl font-black text-slate-950" : "mt-4 text-2xl font-black text-slate-950 sm:text-3xl"}>
          {title} is coming soon in {countryName}
        </h1>
        <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-slate-500 sm:text-base">
          {description ||
            "This service is not active for your registered country yet. You can continue using available free listing options until paid plans are launched."}
        </p>
        {backHref ? (
          <Link
            href={backHref}
            className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-700"
          >
            <ArrowLeft size={18} />
            {backLabel}
          </Link>
        ) : null}
      </section>
    </div>
  );
};

export default CountryComingSoonPanel;
