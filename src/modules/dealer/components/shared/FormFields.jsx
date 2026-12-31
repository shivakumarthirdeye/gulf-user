"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function Field({ label, required, error, children }) {
  const { st } = useLanguage();
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
        {st(label)} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-500">{st(error)}</span>}
    </label>
  );
}

// Plain text input. Pass `icon` (a lucide-react component) to render a
// leading icon inside the field, matching the design reference.
export function Input({ value, onChange, placeholder, type = "text", icon: Icon, iconColor = "text-slate-400" }) {
  const { st } = useLanguage();
  const inputDirection = ["email", "url", "tel", "number"].includes(type) ? "ltr" : undefined;
  return (
    <div className="relative" dir={inputDirection}>
      {Icon && (
        <Icon
          size={16}
          className={`pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 ${iconColor}`}
        />
      )}
      <input
        type={type}
        dir={inputDirection}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={st(placeholder)}
        className={`w-full min-w-0 rounded-xl border border-slate-200 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:py-3 ${
          Icon ? "ps-10 pe-3.5" : "px-3.5"
        }`}
      />
    </div>
  );
}

// Common dialing codes. Extend as needed — value is the ISO code used
// internally, dial is what's shown/prefixed to the stored number.
const COUNTRY_CODES = [
  { iso: "BH", dial: "+973", flag: "🇧🇭", name: "Bahrain", maxLen: 8 },
  { iso: "SA", dial: "+966", flag: "🇸🇦", name: "Saudi Arabia", maxLen: 9 },
  { iso: "AE", dial: "+971", flag: "🇦🇪", name: "UAE", maxLen: 9 },
  { iso: "KW", dial: "+965", flag: "🇰🇼", name: "Kuwait", maxLen: 8 },
  { iso: "QA", dial: "+974", flag: "🇶🇦", name: "Qatar", maxLen: 8 },
  { iso: "OM", dial: "+968", flag: "🇴🇲", name: "Oman", maxLen: 8 },
];

// Phone-style input with a leading icon and an attached country-code
// dropdown. `value` is the local number only; `dialCode`/`onDialCodeChange`
// track the selected country code separately so callers can store them
// however their draft shape expects (e.g. business.phone + business.phoneCode).
export function PhoneInput({
  value,
  onChange,
  dialCode,
  onDialCodeChange,
  placeholder,
  icon: Icon,
  iconColor = "text-slate-400",
}) {
  const { st } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const selected =
    COUNTRY_CODES.find((c) => c.dial === dialCode) || COUNTRY_CODES[0];

  return (
    <div>
      <div dir="ltr" className="relative flex items-stretch" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-[84px] shrink-0 items-center gap-1.5 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-2 text-xs text-slate-600 hover:bg-slate-100 sm:w-[96px]"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm shadow-sm">
            {selected.flag}
          </span>
          <span className="whitespace-nowrap font-medium">{selected.dial}</span>
          <ChevronDown size={12} className="ml-auto shrink-0 text-slate-400" />
        </button>

        <div className="relative min-w-0 flex-1">
          {Icon && (
            <Icon
              size={16}
              className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${iconColor}`}
            />
          )}
          <input
            type="tel"
            inputMode="numeric"
            value={value || ""}
            onChange={(event) => {
              const digitsOnly = event.target.value.replace(/\D/g, "");
              onChange(digitsOnly.slice(0, selected.maxLen));
            }}
            placeholder={st(placeholder)}
            className={`w-full min-w-0 rounded-r-xl border border-slate-200 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
              Icon ? "pl-10 pr-3.5" : "px-3.5"
            }`}
          />
        </div>

        {open && (
          <div className="absolute left-0 top-full z-20 mt-1 max-h-56 w-[min(15rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {COUNTRY_CODES.map((c) => (
              <button
                key={c.iso}
                type="button"
                onClick={() => {
                  onDialCodeChange(c.dial);
                  if (value && value.length > c.maxLen) {
                    onChange(value.slice(0, c.maxLen));
                  }
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-50 text-sm">
                  {c.flag}
                </span>
                <span className="text-slate-700">{c.name}</span>
                <span className="ml-auto text-slate-400">{c.dial}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-1 text-right text-xs text-slate-400">
        {st(`${(value || "").length}/${selected.maxLen} digits`)}
      </div>
    </div>
  );
}

export function Textarea({ value, onChange, placeholder, maxLength }) {
  const { st } = useLanguage();
  const currentLength = (value || "").length;
  const counterClass =
    maxLength && currentLength >= maxLength
      ? "text-red-600"
      : maxLength && currentLength >= maxLength * 0.9
        ? "text-amber-600"
        : "text-slate-400";

  return (
    <div>
      <textarea
        value={value || ""}
        onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
        placeholder={st(placeholder)}
        rows={4}
        maxLength={maxLength}
        className="w-full min-w-0 resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      {maxLength && (
        <div className={`mt-1 text-right text-xs font-medium ${counterClass}`}>
          {st(`${currentLength}/${maxLength} characters`)}
        </div>
      )}
    </div>
  );
}

export function Select({ value, onChange, children, disabled = false }) {
  return (
    <select
      value={value || ""}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-400"
    >
      {children}
    </select>
  );
}

export function StepHeading({ title, description }) {
  const { st } = useLanguage();
  return (
    <div className="mb-5 sm:mb-7">
      <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{st(title)}</h2>
      <p className="mt-1 text-sm text-slate-500">{st(description)}</p>
    </div>
  );
}

export function ReviewRow({ label, value }) {
  const { st } = useLanguage();
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-400">{st(label)}</span>
      <span className="max-w-[60%] break-words text-right font-medium text-slate-700">{value || "—"}</span>
    </div>
  );
}
