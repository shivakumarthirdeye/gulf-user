"use client";

import VehicleCard from "./VehicleCard";
import DealerProfileCard from "./DealerProfileCard";
import FeatureProfileCard from "./FeatureProfileCard";
import { useLanguage } from "@/context/LanguageContext";

import {
  BadgeCheck,
  TrendingUp,
  Boxes,
  Megaphone,
  ChartColumn,
  LayoutGrid,
  MessagesSquare,
  CreditCard,
} from "lucide-react";

const features = [
  {
    icon: BadgeCheck,
    title: "Verified Business Profile",
    desc: "A trusted verified badge that builds buyer confidence and increases inquiry rates.",
  },
  {
    icon: TrendingUp,
    title: "Premium Listing Visibility",
    desc: "Rise to the top of search results and attract buyers who are ready to purchase.",
  },
  {
    icon: Boxes,
    title: "Manage Your Vehicle Inventory",
    desc: "List your entire inventory without restrictions or additional per-listing fees.",
  },
  {
    icon: Megaphone,
    title: "Feature Promotions",
    desc: "Amplify your best listings to reach a wider, targeted audience across the GCC.",
  },
  {
    icon: ChartColumn,
    title: "Listing Performance Analytics",
    desc: "Track views, clicks, and leads for every listing in real time with clear dashboards.",
  },
  {
    icon: LayoutGrid,
    title: "Smart Inventory Management",
    desc: "Manage your entire fleet from one intuitive, centralized dashboard.",
  },
  {
    icon: MessagesSquare,
    title: "Direct Buyer Communication",
    desc: "Connect directly with interested buyers for faster response times and higher conversions.",
  },
  {
    icon: CreditCard,
    title: "Affordable Advertising Plans",
    desc: "Flexible plans designed to fit dealerships of every size and budget.",
  },
];

const mainCards = [
  {
    number: "1",
    Component: VehicleCard,
    title: "Overall Vehicle Details",
  },
  {
    number: "2",
    Component: DealerProfileCard,
    title: "Direct Dealership Profile",
  },
  {
    number: "3",
    Component: FeatureProfileCard,
    title: "Feature Listings",
  },
];

// Hides the scrollbar while keeping swipe/scroll working
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const DealerBenefitsSection = () => {
  const { st } = useLanguage();

  return (
    <section className="overflow-hidden bg-white py-10 sm:py-16 lg:py-[72px]">
      <h2 className="mb-6 px-4 text-center text-2xl font-bold leading-tight text-[#08111F] sm:mb-7 sm:text-3xl lg:text-4xl">
        {st("How can GulfInCart help?")}
      </h2>

      <div className="relative left-1/2 w-screen -translate-x-1/2 bg-[#050B17] py-8 sm:py-10">
        {/* Main cards: swipe row below lg, 3-column grid on lg+ */}
        <div className="mx-auto max-w-[1200px]">
          <div
            className={`flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:scroll-px-5 sm:gap-6 sm:px-5 lg:grid lg:snap-none lg:grid-cols-3 lg:gap-8 lg:overflow-visible lg:pb-0 ${noScrollbar}`}
          >
            {mainCards.map(({ number, Component, title }) => (
              <div
                key={number}
                className="relative flex w-[78%] min-w-[250px] max-w-[320px] shrink-0 snap-start flex-col items-center lg:w-auto lg:max-w-none lg:shrink"
              >
                {/* Big number: desktop only, sits behind the card */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 z-0 hidden select-none text-[60px] font-bold text-[#454A59] lg:-start-3 lg:block"
                >
                  {number}
                </span>

                <div className="relative z-10 flex w-full flex-1 justify-center">
                  <Component />
                </div>

                <h3 className="mt-3 flex items-center gap-2 text-base font-medium text-[#7B7E88] sm:text-lg">
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#454A59] text-xs font-bold text-white lg:hidden"
                  >
                    {number}
                  </span>
                  <span>{st(title)}</span>
                </h3>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 sm:mt-10">
          <h3 className="mb-5 px-4 text-center text-xl font-semibold text-white sm:text-2xl">
            {st("And Many More Ways")}
          </h3>

          <div className="mx-auto max-w-[1200px]">
            {/* 2 per row on mobile/tablet, 4 per row on lg */}
            <div className="grid grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-5 lg:grid-cols-4">
              {features.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="min-w-0 rounded-2xl bg-white p-3 transition hover:-translate-y-1 hover:shadow-xl sm:min-h-[170px] sm:p-4"
                  >
                    <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3FF] sm:mb-3 sm:h-10 sm:w-10">
                      <Icon size={17} className="text-[#2554E8]" />
                    </div>

                    <h4 className="mb-1 break-words text-[13px] font-semibold leading-[18px] text-[#1C2434] sm:text-sm sm:leading-5">
                      {st(item.title)}
                    </h4>

                    <p className="break-words text-[11.5px] leading-4 text-[#7D8596] sm:text-xs sm:leading-5">
                      {st(item.desc)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DealerBenefitsSection;