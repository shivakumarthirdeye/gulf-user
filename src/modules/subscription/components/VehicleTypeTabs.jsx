"use client";

import { useEffect, useRef } from "react";

const VehicleTypeTabs = ({ options, activeValue, onChange }) => {
  const tabRefs = useRef({});

  // Mobile pe active tab ko visible/center me laao
  useEffect(() => {
    tabRefs.current[activeValue]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeValue]);

  return (
    <div
      className="
        mb-4 w-full overflow-x-auto px-4
        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
        sm:mb-5 sm:px-0
        lg:mb-6
      "
    >
      {/* w-max: content ki width; mx-auto: jab jagah ho to center */}
      <div
        role="tablist"
        className="
          mx-auto flex w-max snap-x snap-mandatory gap-2
          sm:gap-3 md:gap-4 lg:gap-5 2xl:gap-6
        "
      >
        {options.map((option) => {
          const isActive = activeValue === option.value;

          return (
            <button
              key={option.value}
              ref={(el) => (tabRefs.current[option.value] = el)}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(option.value)}
              className={`
                shrink-0 snap-center whitespace-nowrap rounded-full border
                px-4 text-[11px] font-black transition
                h-8
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1
                sm:h-9 sm:px-5 sm:text-xs
                md:px-6 md:text-[13px]
                lg:h-10 lg:px-7 lg:text-sm
                2xl:h-11 2xl:px-8 2xl:text-base
                ${
                  isActive
                    ? "border-[#2454ef] bg-[#2454ef] text-white shadow-sm shadow-blue-600/20"
                    : "border-[#ccd4df] bg-white text-[#344054] hover:border-[#2454ef] hover:text-[#2454ef]"
                }
              `}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default VehicleTypeTabs;