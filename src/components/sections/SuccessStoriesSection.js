"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import CountryFlag from "@/components/common/CountryFlag";
import { useLanguage } from "@/context/LanguageContext";
import { getUiAssetUrl } from "@/utils/uiAssets";

const testimonials = [
  {
    name: "Ayesha Batul",
    location: "Bahrain",
    countryIso: "BH",
    initials: "AB",
    image: getUiAssetUrl("ui/testimoials/ayesha-batul-bahrain.webp"),
    review:
      "GulfInCart has a clean and easy-to-use platform. It's great to see a marketplace designed specifically for the automotive needs of people in the Gulf.",
  },
  {
    name: "Dr Fakkirsab",
    location: "Bahrain",
    countryIso: "BH",
    initials: "DF",
    image: getUiAssetUrl("ui/testimoials/dr-fakkirsab-bahrain.webp"),
    imagePosition: "center top",
    review:
      "I like how GulfInCart brings different vehicle categories together in one place. The layout makes it convenient to explore available options.",
  },
  {
    name: "Hannah Deelip Hari Sonar",
    location: "Diyar Al Muharraq, Bahrain",
    countryIso: "BH",
    initials: "HS",
    image: getUiAssetUrl("ui/testimoials/hannah-deelip-bahrain.webp"),
    review:
      "It's encouraging to see a new automotive platform developed for the Gulf region. GulfInCart looks promising, and I'm excited to see how it grows.",
  },
  {
    name: "Ishaq Al Thawadi",
    location: "Bahrain",
    countryIso: "BH",
    initials: "IA",
    image: getUiAssetUrl("ui/testimoials/ishaq-al-bahrain.webp"),
    review:
      "The website has a modern design and a straightforward browsing experience. I appreciate the idea of connecting buyers, sellers, and automotive businesses on one platform.",
  },
  // {
  //   name: "Rojeh Bou Malhab",
  //   location: "United Arab Emirates",
  //   countryIso: "AE",
  //   initials: "RM",
  //   review:
  //     "GulfInCart offers an interesting opportunity for automotive businesses to showcase their vehicles and services. I look forward to seeing more businesses join the platform.",
  // },
  {
    name: "Jonathan",
    location: "Bahrain",
    countryIso: "BH",
    initials: "J",
    image: getUiAssetUrl("ui/testimoials/jonathan-bahrain.webp"),
    review:
      "It's nice to see an automotive marketplace starting in Bahrain with a vision for the wider GCC. I wish the GulfInCart team continued success.",
  },
];

export default function SuccessStoriesSection({
  stories = testimonials,
  showContactBlock = true,
  title = "Testimonials",
  subtitle = "Hear what people across the Gulf are saying about GulfInCart.",
}) {
  const { st, isRtl } = useLanguage();
  const [current, setCurrent] = useState(0);
  const touchStart = useRef(null);
  const activeStories = stories.length ? stories : testimonials;

  const next = () => {
    setCurrent((p) => (p + 1) % activeStories.length);
  };

  const prev = () => {
    setCurrent((p) => (p === 0 ? activeStories.length - 1 : p - 1));
  };

  // Swipe left/right on touch screens
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!touchStart.current) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (isRtl ? dx > 0 : dx < 0) next();
      else prev();
    }
  };

  const activeIndex = current % activeStories.length;

  return (
    <section className="relative mt-8 overflow-hidden bg-[#050b16] text-white sm:mt-10">
      {showContactBlock ? (
        <div className="bg-[#2454ef] px-4 py-7 sm:py-[33px]">
          <div className="mx-auto flex max-w-[760px] flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-10 md:gap-[88px]">
            <h3 className="text-[22px] font-medium leading-tight text-white min-[380px]:text-[26px] sm:text-[32px]">
              {st("Have Any Questions?")}
            </h3>

            <Link
              href="/contact-us"
              className="inline-flex h-[37px] min-w-[151px] shrink-0 items-center justify-center gap-3 rounded-[10px] bg-white px-4 text-[14px] font-semibold text-[#3b3f49] shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {st("Contact us")}
              <ArrowRight size={28} strokeWidth={1.8} className="text-black" />
            </Link>
          </div>
        </div>
      ) : null}

      {/* Section spacing reduced ~20-25% (more on mobile) */}
      <div className="mx-auto max-w-[940px] px-4 pb-8 pt-8 text-center sm:px-6 sm:pb-[64px] sm:pt-[44px] lg:pb-[64px]">
        <h2 className="text-[24px] font-medium leading-tight text-white min-[380px]:text-[28px] sm:text-[36px] lg:text-[44px]">
          {st(title)}
        </h2>

        <p className="mx-auto mt-2 max-w-[710px] text-[14px] font-normal leading-[22px] text-white sm:mt-3 sm:text-[16px] sm:leading-7 lg:text-[18px]">
          {st(subtitle)}
        </p>

        <div className="mx-auto mt-5 w-full max-w-[768px] sm:mt-8 lg:mt-[48px]">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative touch-pan-y rounded-[18px] bg-white px-4 py-4 text-start text-slate-950 shadow-[0_22px_54px_rgba(0,0,0,0.22)] sm:rounded-[23px] sm:px-8 sm:py-7 md:px-[44px] md:pb-[40px] md:pt-[40px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-2 select-none text-[40px] font-semibold leading-none text-[#f3f6ff] sm:right-[36px] sm:top-[20px] sm:text-[56px]"
            >
              &quot;
            </div>

            <div className="flex gap-[5px] text-[#f59b00]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
              ))}
            </div>

            {/* All stories share one grid cell, so the card keeps the height of the
                tallest story and nothing jumps when the slide changes. */}
            <div className="mt-3 grid sm:mt-[18px]" aria-live="polite">
              {activeStories.map((item, index) => {
                const isActive = index === activeIndex;

                return (
                  <div
                    key={`${item.name}-${index}`}
                    aria-hidden={!isActive}
                    className={`col-start-1 row-start-1 transition-opacity duration-300 motion-reduce:transition-none ${
                      isActive ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                  >
                    <p className="max-w-[620px] text-[14px] font-normal leading-[22px] text-[#344057] min-[380px]:text-[15px] sm:text-[18px] sm:leading-[1.5] md:text-[20px]">
                      &quot;{st(item.review)}&quot;
                    </p>

                    <div className="mt-4 flex flex-col gap-3 sm:mt-[28px] sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-[#2454ef] text-[13px] font-semibold text-white sm:h-12 sm:w-12 sm:text-[14px]">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              sizes="(min-width: 640px) 48px, 40px"
                              className="object-cover"
                              style={{ objectPosition: item.imagePosition }}
                            />
                          ) : item.initials}
                        </div>

                        <div className="min-w-0">
                          <p className="break-words text-[14px] font-bold leading-tight text-[#141b2b] sm:text-[16px]">
                            {st(item.name)}
                          </p>

                          <div className="mt-1 flex items-center gap-1.5 text-[12px] font-normal leading-tight text-[#596171] sm:text-[13px]">
                            <CountryFlag countryIso={item.countryIso} className="h-3 w-[18px] shrink-0" />
                            <span className="min-w-0 break-words">
                              {st(item.location)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="mt-3 flex items-center justify-center gap-3 sm:mt-[26px] sm:gap-[31px]">
            <button
              type="button"
              onClick={prev}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#717b90] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:h-6 sm:w-6"
              aria-label={st("Previous story")}
            >
              <ChevronLeft size={21} strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-[8px]">
              {activeStories.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setCurrent(index)}
                  aria-label={st(`Show story ${index + 1}`)}
                  aria-current={activeIndex === index}
                  className="grid h-6 w-6 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true" className={`h-[9px] rounded-full transition-all ${
                    activeIndex === index ? "w-6 bg-[#2454ef]" : "w-[9px] bg-white"
                  }`} />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={next}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#717b90] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:h-6 sm:w-6"
              aria-label={st("Next story")}
            >
              <ChevronRight size={21} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
