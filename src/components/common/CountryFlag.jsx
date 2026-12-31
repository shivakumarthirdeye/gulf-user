"use client";

import * as FlagIcons from "country-flag-icons/react/3x2";

const CountryFlag = ({ countryIso, className = "" }) => {
  const iso = String(countryIso || "").toUpperCase();
  const FlagIcon = FlagIcons[iso];

  if (!FlagIcon) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-sm bg-slate-100 text-[9px] font-bold text-slate-500 ${className}`}
      >
        {iso || "--"}
      </span>
    );
  }

  return (
    <FlagIcon
      title={iso}
      className={`inline-block rounded-[2px] object-cover shadow-sm ring-1 ring-slate-200 ${className}`}
    />
  );
};

export default CountryFlag;
