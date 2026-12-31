"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import CountryFlag from "@/components/common/CountryFlag";

const CountryCodeSelect = ({
  countries,
  disabled = false,
  getCallingCode,
  onChange,
  value,
  className = "",
  placement = "bottom",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const selectedCountry =
    countries.find((country) => country.iso2 === value) || countries[0];

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((previous) => !previous)}
        className="flex h-full w-full items-center justify-between gap-1.5 bg-slate-50 px-2 text-left text-xs font-bold text-slate-800 outline-none transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2"
        aria-label="Phone country code"
      >
        <span className="flex min-w-0 items-center gap-2">
          <CountryFlag countryIso={selectedCountry?.iso2} className="h-4 w-6 shrink-0" />
          <span className="shrink-0">{getCallingCode(selectedCountry?.iso2)}</span>
        </span>
        <ChevronDown size={14} className="shrink-0 text-slate-400" />
      </button>

      {isOpen ? (
        <div
          className={`absolute left-0 z-50 w-[min(16rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl ${
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          <div className="max-h-56 overflow-y-auto">
            {countries.map((country) => (
              <button
                key={country.iso2}
                type="button"
                onClick={() => {
                  onChange(country.iso2);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold transition hover:bg-blue-50 hover:text-blue-600 sm:gap-3 ${
                  country.iso2 === selectedCountry?.iso2
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-700"
                }`}
              >
                <CountryFlag countryIso={country.iso2} className="h-4 w-6 shrink-0" />
                <span className="w-11 shrink-0 font-bold sm:w-12">{getCallingCode(country.iso2)}</span>
                <span className="min-w-0 flex-1 truncate">{country.name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CountryCodeSelect;
