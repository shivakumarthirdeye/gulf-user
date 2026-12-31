"use client";
 
// src/modules/dealer/components/steps/BusinessHoursStep.jsx
 
import { useEffect } from "react";
import { StepHeading } from "../shared/FormFields";
 
const DEFAULT_DAYS = [
  { day: "sun", open: false, open24Hours: false, opens: "", closes: "" },
  { day: "mon", open: true, open24Hours: false, opens: "", closes: "" },
  { day: "tue", open: true, open24Hours: false, opens: "", closes: "" },
  { day: "wed", open: true, open24Hours: false, opens: "", closes: "" },
  { day: "thu", open: true, open24Hours: false, opens: "", closes: "" },
  { day: "fri", open: false, open24Hours: false, opens: "", closes: "" },
  { day: "sat", open: true, open24Hours: false, opens: "", closes: "" },
];
 
const DAY_LABELS = {
  sun: "Sun",
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
};
 
const DAY_FULL_LABELS = {
  sun: "Sunday",
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
};
 
const DAY_ORDER = DEFAULT_DAYS.map((item) => item.day);
 
// Desktop grid (md and up). Mobile uses stacked cards instead.
const DESKTOP_GRID = "md:grid-cols-[100px_1fr_150px_150px_110px]";
 
const sortHoursByWeekStart = (hours) => {
  const byDay = Object.fromEntries(hours.map((item) => [item.day, item]));
 
  return DAY_ORDER.map((day) => byDay[day]).filter(Boolean);
};
 
function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 md:h-6 md:w-11 ${
        checked ? "bg-blue-600" : "bg-slate-200"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform md:h-4 md:w-4 ${
          checked ? "translate-x-6 rtl:-translate-x-6 md:translate-x-6 md:rtl:-translate-x-6" : "translate-x-1 rtl:-translate-x-1"
        }`}
      />
    </button>
  );
}
 
// Auto-inserts the ":" as the user types digits, so "0900" becomes "09:00"
// without them having to type the colon themselves. Caps at HH:MM length.
function formatTimeInput(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
 
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
 
// Full validation only once the user has typed a complete HH:MM — partial
// entries like "0" or "09:" are left alone so they're not fighting the
// input while still typing.
function isCompleteAndValid(value) {
  const match = value.match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}
 
function TimeInput({ value, disabled, onChange, label, ariaLabel }) {
  const currentValue = value || "";
  const showError =
    currentValue.length > 0 &&
    !isCompleteAndValid(currentValue) &&
    currentValue.length >= 5;
 
  return (
    <label className="block min-w-0">
      {/* Visible label on mobile only — desktop has column headers */}
      <span className="mb-1 block text-xs font-medium text-slate-500 md:hidden">
        {label}
      </span>
      <input
        dir="ltr"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel}
        disabled={disabled}
        value={currentValue}
        placeholder="HH:MM"
        maxLength={5}
        onChange={(event) => {
          const formatted = formatTimeInput(event.target.value);
          onChange(formatted);
        }}
        onBlur={() => {
          // If they leave the field incomplete/invalid, clear it so invalid
          // draft data cannot slip into review or public display.
          if (currentValue && !isCompleteAndValid(currentValue)) {
            onChange("");
          }
        }}
        // text-base on mobile stops iOS Safari from zooming on focus;
        // h-11 gives a comfortable 44px touch target.
        className={`h-11 w-full rounded-lg border bg-white px-3 text-center text-base tabular-nums placeholder:text-slate-300 focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-300 md:h-10 md:text-sm ${
          showError
            ? "border-red-300 focus:border-red-400 focus:ring-red-100"
            : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
        }`}
      />
    </label>
  );
}
 
function Open24Checkbox({ checked, disabled, onChange, className = "" }) {
  return (
    <label
      className={`flex items-center gap-2 text-xs font-medium ${
        disabled ? "text-slate-300" : "cursor-pointer text-slate-600"
      } ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 rounded border-slate-300 text-blue-600 disabled:opacity-50 md:h-4 md:w-4"
      />
      Open 24 Hours
    </label>
  );
}
 
export default function BusinessHoursStep({ draft, updateDraft, errors }) {
  const hours = sortHoursByWeekStart(Array.isArray(draft.hours) ? draft.hours : []);
 
  // Seed default 7-day schedule the first time this step is opened —
  // days default open/closed, but times are left blank for manual entry.
  useEffect(() => {
    if (hours.length === 0) {
      updateDraft({ hours: DEFAULT_DAYS });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
 
  const updateDay = (index, patch) => {
    const updatedHours = hours.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    updateDraft({ hours: updatedHours });
  };
 
  const copyToAll = (index) => {
    const source = hours[index];
    if (!source) return;
 
    const updatedHours = hours.map((item) => ({
      ...item,
      open: source.open,
      open24Hours: Boolean(source.open24Hours),
      opens: source.opens,
      closes: source.closes,
    }));
    updateDraft({ hours: updatedHours });
  };
 
  const toggleOpen = (index, item, checked) =>
    updateDay(index, {
      open: checked,
      // No auto-filled times on toggle — leave whatever the user already
      // typed (or blank) untouched; only clear them when switched to Closed.
      open24Hours: checked ? Boolean(item.open24Hours) : false,
      opens: checked ? item.opens : "",
      closes: checked ? item.closes : "",
    });
 
  const toggle24Hours = (index, item, checked) =>
    updateDay(index, {
      open24Hours: checked,
      opens: checked ? "" : item.opens,
      closes: checked ? "" : item.closes,
    });
 
  return (
    <div className="p-4 sm:p-6">
      <StepHeading
        title="Business Hours"
        description={`Set your weekly operating hours. Use "Copy to all" to apply one schedule to every day.`}
      />
 
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        {/* Column headers — desktop only */}
        <div
          className={`hidden bg-slate-50 px-5 py-4 text-xs font-semibold text-slate-500 md:grid ${DESKTOP_GRID}`}
        >
          <span>Day</span>
          <span>Status</span>
          <span>Opens</span>
          <span>Closes</span>
          <span />
        </div>
 
        <div className="divide-y divide-slate-100 md:border-t md:border-slate-100">
          {hours.map((item, index) => {
            const dayLabel = DAY_LABELS[item.day] || item.day;
            const dayFullLabel = DAY_FULL_LABELS[item.day] || item.day;
            const timesDisabled = !item.open || item.open24Hours;
 
            return (
              <div
                key={item.day}
                className={`grid gap-3 px-4 py-4 sm:px-5 md:items-center md:gap-4 ${DESKTOP_GRID} ${
                  item.open ? "" : "bg-slate-50/60 md:bg-transparent"
                }`}
              >
                {/* Mobile row 1: day + toggle. On desktop `contents` lets the
                    children sit directly in the grid columns. */}
                <div className="flex items-center justify-between gap-3 md:contents">
                  <span className="text-base font-semibold text-slate-800 md:text-sm">
                    <span className="md:hidden">{dayFullLabel}</span>
                    <span className="hidden md:inline">{dayLabel}</span>
                  </span>
 
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-3">
                      <span
                        className={`order-first text-sm md:order-none md:hidden ${
                          item.open
                            ? "font-medium text-emerald-600"
                            : "text-slate-400"
                        }`}
                      >
                        {item.open ? "Open" : "Closed"}
                      </span>
                      <ToggleSwitch
                        checked={item.open}
                        label={`${dayFullLabel} open`}
                        onChange={(checked) => toggleOpen(index, item, checked)}
                      />
                      <span
                        className={`hidden md:inline ${
                          item.open
                            ? "font-medium text-emerald-600"
                            : "text-slate-400"
                        }`}
                      >
                        {item.open ? "Open" : "Closed"}
                      </span>
                    </div>
 
                    {/* Desktop: 24h checkbox sits under the toggle */}
                    <Open24Checkbox
                      className="hidden md:flex"
                      checked={Boolean(item.open24Hours)}
                      disabled={!item.open}
                      onChange={(checked) => toggle24Hours(index, item, checked)}
                    />
                  </div>
                </div>
 
                {/* Mobile: 24h checkbox as its own row, only for open days */}
                {item.open && (
                  <Open24Checkbox
                    className="md:hidden"
                    checked={Boolean(item.open24Hours)}
                    disabled={false}
                    onChange={(checked) => toggle24Hours(index, item, checked)}
                  />
                )}
 
                {/* Time inputs: two columns on mobile, hidden when closed or
                    24h (to keep cards short). Always visible on desktop. */}
                <div
                  className={`grid-cols-2 gap-3 md:contents ${
                    timesDisabled ? "hidden md:contents" : "grid"
                  }`}
                >
                  <TimeInput
                    label="Opens"
                    ariaLabel={`${dayFullLabel} opening time`}
                    value={item.opens}
                    disabled={timesDisabled}
                    onChange={(value) => updateDay(index, { opens: value })}
                  />
                  <TimeInput
                    label="Closes"
                    ariaLabel={`${dayFullLabel} closing time`}
                    value={item.closes}
                    disabled={timesDisabled}
                    onChange={(value) => updateDay(index, { closes: value })}
                  />
                </div>
 
                {/* Mobile hint for 24h days */}
                {item.open && item.open24Hours && (
                  <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 md:hidden">
                    Open all day — no opening or closing time needed.
                  </p>
                )}
 
                <button
                  type="button"
                  onClick={() => copyToAll(index)}
                  className="-mx-1 flex h-9 items-center self-start rounded-md px-1 text-sm font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 md:mx-0 md:justify-center md:self-auto"
                >
                  Copy to all
                  <span className="ml-1 md:hidden">days</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
 
      {hours.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">
          No business hours configured.
        </p>
      )}
 
      {errors?.hours && (
        <p className="mt-3 text-sm text-red-500">{errors.hours}</p>
      )}
 
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Hours Summary
        </p>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap">
          {hours.map((item) => (
            <span
              key={item.day}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs font-medium sm:inline-flex sm:justify-start sm:gap-1 sm:rounded-full sm:py-1.5 ${
                item.open
                  ? "border-blue-200 bg-white text-blue-700"
                  : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              <span>{DAY_LABELS[item.day] || item.day}</span>
              <span className="tabular-nums">
                {item.open && item.open24Hours
                  ? "24 Hours"
                  : item.open
                  ? `${item.opens || "--:--"}–${item.closes || "--:--"}`
                  : "Closed"}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
