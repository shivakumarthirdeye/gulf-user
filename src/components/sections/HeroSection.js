"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, Home, Rocket } from "lucide-react";

import HeroImageScroller from "./HeroImageScroller";
import { dealerApi } from "@/modules/dealer/api/dealerApi";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";

const highlights = [
  {
    text: "Create your verified business profile",
    icon: BadgeCheck,
  },
  {
    text: "Showcase your vehicle inventory",
    icon: Home,
  },
  {
    text: "Promote featured listings",
    icon: Rocket,
  },
];

const HeroSection = () => {
  const router = useRouter();
  const { st, isRtl } = useLanguage();
  const { showToast } = useToast();

  const handleBecomeDealer = async () => {
    try {
      const result = await dealerApi.checkDealerProfile();

      if (result.exists) {
        showToast(st("Dealer profile already exists"), "error");
        return;
      }

      router.push("/become-a-dealer/setup");
    } catch (error) {
      console.error("Dealer check failed", error);
      showToast(st("Unable to check dealer profile"), "error");
    }
  };

  return (
    <section
      className="relative overflow-hidden bg-cover bg-center bg-no-repeat pt-14 md:pt-20 lg:pt-[102px]"
      style={{
        backgroundImage: "url('/images/dealer.png')",
      }}
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Readability overlay: only below lg, desktop look stays unchanged */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/45 lg:bg-transparent"
      />

      <div className="site-container relative grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-2 lg:gap-6 lg:py-9">
        {/* Left */}
        <div className="flex min-w-0 flex-col justify-center px-1 sm:px-0 lg:ps-12">
          <h1 className="text-[1.75rem] font-bold leading-tight text-white min-[380px]:text-3xl sm:text-5xl lg:text-5xl">
            <span className="block">{st("Grow Your")}</span>
            <span className="block">{st("Dealership.")}</span>
            <span className="block text-blue-400">{st("Reach More")}</span>
            <span className="block">{st("Buyers.")}</span>
          </h1>

          <ul className="mt-5 space-y-3 sm:mt-8">
            {highlights.map(({ text, icon: Icon }) => (
              <li
                key={text}
                className="flex items-start gap-3 text-[13px] leading-snug text-white/85 sm:items-center sm:text-[14px]"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-white sm:mt-0">
                  <Icon size={13} strokeWidth={2.5} className="text-white" />
                </span>
                <span className="min-w-0">{st(text)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:flex-wrap sm:mt-7">
            <button
              type="button"
              onClick={handleBecomeDealer}
              className="w-full rounded-lg bg-blue-600 px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-[420px]:w-auto min-[420px]:py-2.5"
            >
              {st("Become a Dealer")}
            </button>

            <button
              type="button"
              onClick={() => router.push("/pricing-plans")}
              className="w-full rounded-lg bg-white/10 px-5 py-3 text-center text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-[420px]:w-auto min-[420px]:py-2.5"
            >
              {st("View Pricing & Plans")}
            </button>
          </div>
        </div>

        {/* Right */}
        <div className="min-w-0 w-full overflow-hidden">
          <HeroImageScroller />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
