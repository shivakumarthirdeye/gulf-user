"use client";

import { useEffect, useRef } from "react";
import { LISTING_TABS } from "../listings.constants";

const ListingsTabs = ({ activeTab, onChange, statusCounts }) => {
  const tabRefs = useRef({});

  // Mobile pe active tab ko visible/center me laao
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeTab]);

  return (
    <div
      role="tablist"
      className="
        flex w-full snap-x snap-mandatory gap-1 overflow-x-auto
        rounded-xl bg-white p-1 shadow-sm
        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
        md:gap-1.5 md:p-1.5
        2xl:gap-2 2xl:p-2
      "
    >
      {LISTING_TABS.map((tab) => {
        const count = statusCounts?.[tab.key] ?? 0;
        const isActive = activeTab === tab.key;

        return (
          <button
            key={tab.key}
            ref={(el) => (tabRefs.current[tab.key] = el)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`
              flex shrink-0 snap-center items-center justify-center whitespace-nowrap
              rounded-lg px-3 py-2 text-xs font-semibold transition
              focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400
              sm:flex-1 sm:px-4 sm:py-2.5 sm:text-sm
              lg:px-5 lg:text-[15px]
              2xl:py-3 2xl:text-base
              ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }
            `}
          >
            {tab.label}

          
              <span
                className={`
                  ml-1.5 inline-flex h-5 min-w-[20px] items-center justify-center
                  rounded-full px-1.5 text-[11px] font-bold
                  sm:text-xs 2xl:h-6 2xl:min-w-[24px] 2xl:text-sm
                  ${
                    isActive
                      ? "bg-white text-blue-600"
                      : tab.key === "pending"
                      ? "bg-amber-100 text-amber-700"
                      : tab.key === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-slate-100 text-slate-600"
                  }
                `}
              >
                {count}
              </span>
          </button>
        );
      })}
    </div>
  );
};

export default ListingsTabs;