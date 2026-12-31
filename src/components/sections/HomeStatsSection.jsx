"use client";
import LocalizedText from "@/components/i18n/LocalizedText";
import { useLanguage } from "@/context/LanguageContext";


import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Building2, Eye, Globe2, Tag, UserRound, WalletCards } from "lucide-react";

/* ---------------------------------------------------------
   Tokens
--------------------------------------------------------- */
const BLUE = "#1D4ED8"; // site blue
const BG = "#ffff"; // section background (dark navy)
const SURFACE = "#1D4ED8"; // card surface on dark
const LINE = "rgba(255,255,255,0.10)";

/* ---------------------------------------------------------
   Helpers
--------------------------------------------------------- */
const compactNumber = (value, language = "en") => {
  const number = Math.max(0, Number(value || 0));
  if (language === "ar") {
    return new Intl.NumberFormat("ar", { notation: "compact", maximumFractionDigits: 1 }).format(number);
  }
  const units = [
    { value: 1_000_000_000, suffix: "B" },
    { value: 1_000_000, suffix: "M" },
    { value: 1_000, suffix: "K" },
  ];
  const unit = units.find((item) => number >= item.value);
  if (!unit) return String(Math.round(number));
  const next = number / unit.value;
  return `${next >= 100 ? Math.round(next) : Number(next.toFixed(1))}${unit.suffix}`;
};

const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3);

/* ---------------------------------------------------------
   Clock — useSyncExternalStore (no setState inside an effect,
   so no "cascading renders" error, and no hydration mismatch)
--------------------------------------------------------- */
const subscribeClock = (onChange) => {
  const id = setInterval(onChange, 30_000);
  return () => clearInterval(id);
};
const getClock = () =>
  new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const getServerClock = () => "";

const SyncBadge = () => {
  const now = useSyncExternalStore(subscribeClock, getClock, getServerClock);
  return (
    <div
      className="flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold text-slate-300"
      style={{ borderColor: LINE, background: "rgba(255,255,255,0.04)" }}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1D4ED8] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22c55e]" />
      </span>
      Synced {now && `at ${now}`}
    </div>
  );
};

/* ---------------------------------------------------------
   AnimatedValue — counts up once, from 0 to the real value
--------------------------------------------------------- */
const AnimatedValue = ({ value, suffix = "", delay = 0, exact = false }) => {
  const { language } = useLanguage();
  const target = Math.max(0, Number(value || 0));
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    let raf;
    let timeout;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        timeout = setTimeout(() => {
          const duration = 1300;
          const startedAt = performance.now();
          const tick = (now) => {
            const progress = Math.min((now - startedAt) / duration, 1);
            setDisplayValue(Math.round(target * easeOutCubic(progress)));
            if (progress < 1) raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        }, delay);

        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (timeout) clearTimeout(timeout);
    };
  }, [target, delay]);

  return (
    <span ref={ref} className="tabular-nums">
      {exact ? displayValue.toLocaleString(language) : compactNumber(displayValue, language)}
      {suffix}
    </span>
  );
};

/* ---------------------------------------------------------
   Variant A — one panel, six columns, hairline dividers
--------------------------------------------------------- */
const StripVariant = ({ items }) => (
  <div className="mt-8 overflow-hidden rounded-2xl border" style={{ borderColor: LINE }}>
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
      style={{ background: SURFACE }}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="border-white px-6 py-8 max-sm:nth-[2n]:border-s max-sm:nth-[n+3]:border-t sm:max-lg:nth-[3n+2]:border-s sm:max-lg:nth-[3n]:border-s sm:max-lg:nth-[n+4]:border-t lg:not-first:border-s"
          >
            <Icon size={18} strokeWidth={2.25} className="text-[#6b93f5]" />
            <p className="mt-4 text-[32px] font-bold leading-none tracking-tight text-white sm:text-[36px]">
              <AnimatedValue value={item.value} suffix={item.plus && item.value > 0 ? "+" : ""} delay={90 * index} exact={item.exact} />
            </p>
            <p className="mt-2 text-[13px] font-medium text-blue-100"><LocalizedText>{item.label}</LocalizedText></p>
          </div>
        );
      })}
    </div>
  </div>
);

/* ---------------------------------------------------------
   Variant B — 3 x 2 cards, first card highlighted in site blue
--------------------------------------------------------- */
const CardsVariant = ({ items }) => (
  <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {items.map((item, index) => {
      const Icon = item.icon;
      const featured = index === 0;
      return (
        <div
          key={item.label}
          className="rounded-2xl border p-7"
          style={
            featured
              ? { background: BLUE, borderColor: BLUE }
              : { background: SURFACE, borderColor: LINE }
          }
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
            style={{ background: featured ? "rgba(255,255,255,0.18)" : BLUE }}
          >
            <Icon size={22} strokeWidth={2.25} />
          </span>
          <p className="mt-7 text-[40px] font-bold leading-none tracking-tight text-white">
            <AnimatedValue value={item.value} suffix={item.plus && item.value > 0 ? "+" : ""} delay={90 * index} exact={item.exact} />
          </p>
          <p className={`mt-3 text-[16px] ${featured ? "text-blue-100" : "text-slate-400"}`}>
            <LocalizedText>{item.label}</LocalizedText>
          </p>
        </div>
      );
    })}
  </div>
);

/* ---------------------------------------------------------
   Variant C — one hero number on the left, ledger list on the right
--------------------------------------------------------- */
const SplitVariant = ({ items }) => {
  const [first, ...rest] = items;
  const FirstIcon = first.icon;
  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div
        className="flex flex-col justify-between rounded-2xl p-8"
        style={{ background: "#1D4ED8" , minHeight: 260 }}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-white">
          <FirstIcon size={22} strokeWidth={2.25} color="white" />
        </span>
        <div>
          <p className="text-[64px] font-bold leading-none tracking-tight text-white sm:text-[80px]">
            <AnimatedValue value={first.value} suffix={first.plus && first.value > 0 ? "+" : ""} />
          </p>
          <p className="mt-3 text-[17px] text-blue-100"><LocalizedText>{first.label}</LocalizedText></p>
        </div>
      </div>

      <ul
        className="divide-y rounded-2xl border"
        style={{ background: SURFACE, borderColor: LINE, "--tw-divide-opacity": 1 }}
      >
        {rest.map((item, index) => {
          const Icon = item.icon;
          return (
            <li
              key={item.label}
              className="flex items-center gap-4 px-6 py-5"
              style={{ borderColor: LINE }}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ background: "rgba(29,78,216,0.35)" }}
              >
                <Icon size={19} strokeWidth={2.25} className="text-[#8fb0ff]" />
              </span>
              <div className="flex-1 text-[15px] text-slate-300">
                <LocalizedText>{item.label}</LocalizedText>
              </div>
              <span className="text-[26px] font-bold tracking-tight text-white">
                <AnimatedValue
                  value={item.value}
                  suffix={item.plus && item.value > 0 ? "+" : ""}
                  delay={90 * (index + 1)}
                  exact={item.exact}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/* ---------------------------------------------------------
   HomeStatsSection
   variant: "strip" | "cards" | "split"
--------------------------------------------------------- */
const HomeStatsSection = ({ stats = {}, labels = {}, variant = "strip" }) => {
  const items = useMemo(
    () => [
      { label: labels.activeListings || "Active listings", value: stats.activeListings, icon: Tag, plus: true },
      { label: labels.registeredUsers || "Registered users", value: stats.registeredUsers, icon: UserRound, plus: true },
      { label: labels.dealersAndShowrooms || "Dealers & showrooms", value: stats.dealersAndShowrooms, icon: Building2, plus: true },
      { label: labels.vehiclesSold || "Vehicles sold", value: stats.vehiclesSold, icon: WalletCards, plus: true },
      {
        label: labels.countryVisitors || "Visitors",
        value: stats.countryVisitors,
        icon: Eye,
        exact: true,
      },
      { label: labels.gccCountries || "GCC countries", value: stats.gccCountries, icon: Globe2, plus: false },
    ],
    [stats, labels],
  );

  const Body = variant === "cards" ? CardsVariant : variant === "split" ? SplitVariant : StripVariant;

  return (
    <section className="mt-10 py-14" style={{ }}>
      <div className="site-container">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[560px]">
            <h2 className="text-[26px] font-black leading-tight tracking-tight  sm:text-[30px]">
              <LocalizedText>{labels.title || "The numbers behind the platform"}</LocalizedText>
            </h2>
          </div>
          {/* <SyncBadge /> */}
        </div>

        <Body items={items} />
      </div>
    </section>
  );
};

export default HomeStatsSection;
