"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Eye,
  Headphones,
  Rocket,
  Search,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { formatServicePrice, getServiceCountryCurrency } from "@/constants/serviceLocations";
import { useLanguage } from "@/context/LanguageContext";
import { useLocation } from "@/context/LocationContext";

const cardImages = [
  "/images/car1-home-597.webp",
  "/images/car2-home-582.webp",
  "/images/car3-home-597.webp",
  "/images/car4.png",
  "/images/car5.png",
  "/images/car6.png",
];

const cardImageSources = {
  [cardImages[0]]: `/images/car1-home-320.webp 320w, ${cardImages[0]} 597w`,
  [cardImages[1]]: `/images/car2-home-320.webp 320w, ${cardImages[1]} 582w`,
  [cardImages[2]]: `/images/car3-home-320.webp 320w, ${cardImages[2]} 597w`,
};

const MOBILE_BASE_WIDTH = 24 + 360 + 24 + 360 + 24; // 792 -> side padding ke saath

// Laptop: both promo columns (24px + 360px, 72px gap, 360px + 24px) are laid out
// on an 840px stage and scaled to fit the available width, so neither column is cropped.
const LAPTOP_BASE_WIDTH = 24 + 360 + 72 + 360 + 24; // 840

const MobileShowcase = ({ currency, st }) => {
  const wrapperRef = useRef(null);
  const [scale, setScale] = useState(0.45);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const update = () => setScale(el.clientWidth / MOBILE_BASE_WIDTH);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="relative h-[250px] w-full overflow-hidden min-[420px]:h-[290px] sm:h-[440px] min-[1024px]:hidden"
    >
      {/* fade edges */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[40px] bg-gradient-to-b from-black via-black/80 to-transparent sm:h-[50px]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[40px] bg-gradient-to-t from-black via-black/80 to-transparent sm:h-[50px]" />

      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: MOBILE_BASE_WIDTH,
          transform: `scale(${scale})`,
        }}
      >
        <AnimatedColumn
          currency={currency}
          st={st}
          direction="down"
          images={[cardImages[0], cardImages[1], cardImages[2]]}
          className="left-[24px] top-0"
        />

        <AnimatedColumn
          currency={currency}
          st={st}
          direction="up"
          featured
          images={[cardImages[3], cardImages[4], cardImages[5]]}
          className="left-[408px] top-[-120px]"
        />
      </div>
    </div>
  );
};

const LaptopShowcase = ({ currency, st }) => {
  const wrapperRef = useRef(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const update = () => {
      const width = el.clientWidth;
      if (width) setScale(width / LAPTOP_BASE_WIDTH);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="absolute inset-y-0 right-0 hidden w-[55%] overflow-hidden min-[1024px]:max-[1439px]:block"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[70px] bg-gradient-to-b from-black via-black/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[70px] bg-gradient-to-t from-black via-black/90 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[45px] bg-gradient-to-r from-black via-black/75 to-transparent" />

      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: LAPTOP_BASE_WIDTH,
          transform: `scale(${scale})`,
        }}
      >
        <AnimatedColumn
          currency={currency}
          st={st}
          direction="down"
          images={[cardImages[0], cardImages[1], cardImages[2]]}
          className="left-[24px] top-0"
        />

        <AnimatedColumn
          currency={currency}
          st={st}
          direction="up"
          featured
          images={[cardImages[3], cardImages[4], cardImages[5]]}
          className="left-[456px] top-[-120px]"
        />
      </div>
    </div>
  );
};

const dealerBenefits = [
  {
    title: "Build trust and credibility",
    icon: BadgeCheck,
  },
  {
    title: "Get more visibility",
    icon: Eye,
  },
  {
    title: "Dedicated Dealer Support",
    icon: Headphones,
  },
  {
    title: "Easy and quick listings",
    icon: Search,
  },
];

const AnimatedCard = ({
  currency,
  image,
  st,
  title = "Mercedes G Wagon",
  featured = false,
}) => {
  return (
    <div className="overflow-hidden rounded-[16px] border-[2px] border-white/65 bg-[#353535] p-[22px] shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
      <div className="overflow-hidden rounded-[16px] bg-white">
        <div className="relative h-[200px] overflow-hidden">
          <img
            src={image}
            srcSet={cardImageSources[image]}
            sizes={cardImageSources[image] ? "(max-width: 1023px) 36vw, 312px" : undefined}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />

          {featured && (
            <span className="absolute left-4 top-4 rounded-full bg-[#a95500] px-3.5 py-1 text-[11px] font-bold text-white">
              {st("Featured")}
            </span>
          )}

          <span className="absolute right-4 top-4 rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white">
            {st("Save")}
          </span>

          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white">
            <Eye size={13} strokeWidth={2} />
            1,205
          </span>
        </div>

        <div className="px-5 pb-5 pt-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[20px] font-black leading-none text-[#202124]">
              {formatServicePrice(285000, { currency })}
            </p>

            <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#596171]">
              <Clock3 size={12} />{st("2 Days ago")}
            </span>
          </div>

          <p className="mt-2 text-[16px] font-semibold leading-none text-[#2454ef]">
            {title}
          </p>

          <div className="mt-2 flex gap-2">
            {["2023", "Diesel", "6533 km", "Automatic"].map((item) => (
              <span
                key={item}
                className="whitespace-nowrap rounded-full bg-[#f4f4f5] px-3 py-1 text-[10px] font-semibold text-[#596171]"
              >
                {st(item)}
              </span>
            ))}
          </div>

          {featured ? (
            <>
              <button
                type="button"
                className="mt-4 flex h-[42px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2454ef] to-[#25074f] text-[14px] font-bold text-white"
              >
                <Rocket size={16} fill="currentColor" />
                {st("Feature Listing")}
              </button>

              <div className="mt-4 flex items-center gap-3">
                <Star
                  size={38}
                  strokeWidth={1.5}
                  className="shrink-0 fill-[#ffae22] text-[#ffae22]"
                />

                <div>
                  <p className="text-[12px] font-black text-black">
                    {st("Get more views")}
                  </p>

                  <p className="mt-0.5 text-[10px] font-medium text-black">
                    {st("Increase your visibility and get more leads")}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 text-[11px] font-medium text-[#596171]">
                {st("Riyadh, UAE")}
              </p>

              <p className="mt-2 flex items-center gap-1.5 text-[12px] font-bold text-[#202124]">
                {st("Desert Agri Equipment")}
                <CheckCircle2 size={14} className="fill-[#2dcc70] text-white" />
              </p>

              <button
                type="button"
                className="mt-4 h-[32px] w-full rounded-full bg-[#2454ef] text-[14px] font-bold text-white"
              >
                {st("View Details")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const AnimatedColumn = ({
  currency,
  images,
  st,
  direction = "up",
  featured = false,
  className = "",
}) => {
  const loopImages = [...images, ...images];

  const animationName =
    direction === "up" ? "dealer-loop-up" : "dealer-loop-down";

  return (
    <div
      className={`absolute flex w-[360px] flex-col gap-6 ${className}`}
      style={{
        animation: `${animationName} 22s linear infinite`,
      }}
    >
      {loopImages.map((image, index) => (
        <AnimatedCard
          key={`${image}-${index}`}
          currency={currency}
          image={image}
          st={st}
          featured={featured || index % 2 === 1}
          title={index % 2 === 0 ? "2023 BMW 530i M Sport" : "Mercedes G Wagon"}
        />
      ))}
    </div>
  );
};

const BecomeDealerBanner = () => {
  const router = useRouter();
  const { st, language } = useLanguage();
  const { selectedCountry } = useLocation();
  const selectedCurrency = getServiceCountryCurrency(selectedCountry?.iso2);
  const isArabic = language === "ar";
  const startListing = () => {
    router.push("/become-a-dealer");
  };

  return (
    <section dir="ltr" className="relative overflow-hidden rounded-[20px] bg-black text-white shadow-sm sm:rounded-[24px]">
      {/*
        Mobile (< 640px) values are the compact ones; every `sm:` value below is
        the original value, so tablet and desktop are unchanged.
      */}
      <div dir={isArabic ? "rtl" : "ltr"} className="relative z-20 px-4 pb-2 pt-5 sm:px-10 sm:pb-4 sm:pt-8 lg:w-[46%] lg:px-[62px] lg:py-8">
        <h2 className="text-[26px] font-semibold leading-tight sm:text-[40px]">
          {st("Become a dealer")}
        </h2>

        <div className="mt-3 space-y-2 text-[13px] leading-5 sm:mt-8 sm:space-y-4 sm:text-[16px] sm:leading-none">
          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e6e6e6]" />
            {st("List your vehicle")}
          </p>

          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e6e6e6]" />
            {st("Build your business profile")}
          </p>

          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e6e6e6]" />
            {st("Feature your listings")}
          </p>
        </div>

        <p className="mt-4 text-[15px] font-normal leading-5 text-white sm:mt-7 sm:text-[20px] sm:leading-none">
          {st("Reach serious buyers across the Gulf")}
        </p>

        <div className="mt-4 grid gap-x-8 gap-y-2.5 text-white sm:mt-8 sm:grid-cols-2 sm:gap-y-8">
          {dealerBenefits.map(({ title, icon: Icon }) => (
            <span
              key={title}
              className="flex min-w-0 items-center gap-2.5"
            >
              <Icon
                size={18}
                strokeWidth={2}
                className="shrink-0 text-white sm:h-5 sm:w-5"
              />

              <span className="text-[13px] font-normal leading-5 sm:text-[14px] sm:leading-none">
                {st(title)}
              </span>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={startListing}
          className="mt-5 inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[11px] border border-[#2454ef] bg-white text-[14px] font-semibold text-black transition-colors hover:bg-blue-50 sm:mt-[54px] sm:h-[50px] sm:max-w-[220px] sm:text-[18px]"
        >
          {st("Start Listing")}
        </button>
      </div>

      {/* Mobile + tablet (< 1024px) */}
      <MobileShowcase currency={selectedCurrency} st={st} />

      {/* Laptop (1024px - 1439px): both columns scaled to fit */}
      <LaptopShowcase currency={selectedCurrency} st={st} />

      {/* Desktop (>= 1440px): original layout, unchanged */}
      <div className="relative hidden h-full overflow-hidden min-[1440px]:absolute min-[1440px]:inset-y-0 min-[1440px]:right-0 min-[1440px]:block min-[1440px]:w-[55%]">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[90px] bg-gradient-to-b from-black via-black/90 to-transparent" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[90px] bg-gradient-to-t from-black via-black/90 to-transparent" />

        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[65px] bg-gradient-to-r from-black via-black/75 to-transparent" />

        <AnimatedColumn
          currency={selectedCurrency}
          st={st}
          direction="down"
          images={[cardImages[0], cardImages[1], cardImages[2]]}
          className="left-[24px] top-[-410px]"
        />

        <AnimatedColumn
          currency={selectedCurrency}
          st={st}
          direction="up"
          featured
          images={[cardImages[3], cardImages[4], cardImages[5]]}
          className="left-[455px] top-[-70px]"
        />
      </div>

      <style jsx global>{`
        @keyframes dealer-loop-up {
          from {
            transform: translateY(0);
          }

          to {
            transform: translateY(-50%);
          }
        }

        @keyframes dealer-loop-down {
          from {
            transform: translateY(-50%);
          }

          to {
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          [style*="dealer-loop-up"],
          [style*="dealer-loop-down"] {
            animation-play-state: paused !important;
          }
        }

        [dir="rtl"] [style*="dealer-loop-up"],
        [dir="rtl"] [style*="dealer-loop-down"] {
          direction: ltr;
        }
      `}</style>
    </section>
  );
};

export default BecomeDealerBanner;
