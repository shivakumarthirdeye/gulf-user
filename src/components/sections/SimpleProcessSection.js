"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const steps = [
  {
    number: "1",
    step: "STEP 01",
    title: "Create Dealer Account",
    description:
      "Complete your registration in minutes. Submit your details for verification and get your dealership profile live once approved.",
    icon: "/images/process-account.png",
  },
  {
    number: "2",
    step: "STEP 02",
    title: "List Your Inventory",
    description:
      "Upload your vehicles with photos, specifications and pricing. Make your inventory accessible to potential buyers across the Gulf.",
    icon: "/images/process-car.png",
  },
  {
    number: "3",
    step: "STEP 03",
    title: "Receive Buyer Inquiries",
    description:
      "Connect directly with interested buyers through your dashboard and manage inquiries more efficiently.",
    icon: "/images/process-handshake.png",
  },
];

export default function SimpleProcessSection() {
  const { st } = useLanguage();

  return (
    <section className="bg-white pb-10 pt-10 sm:pt-16 lg:pb-0">
      <div className="site-container">
        {/* Heading */}
        <div className="mb-8 px-1 text-center sm:-mt-5 sm:mb-10">
          <span className="inline-block rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-600">
            {st("Simple Process")}
          </span>

          <h2 className="mt-4 text-[1.65rem] font-bold leading-tight text-gray-900 min-[380px]:text-3xl sm:text-4xl">
            {st("Up and running in minutes.")}
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
            {st(
              "Three steps to start reaching thousands of buyers across the Gulf.",
            )}
          </p>
        </div>

        {/* Timeline: vertical below lg, 3 columns on lg+ */}
        <div className="relative mt-8 sm:mt-12">
          {/* Horizontal line (desktop only) */}
          <div className="absolute left-[17%] right-[17%] top-12 hidden h-px bg-blue-50 lg:block" />

          <div className="relative z-10 mx-auto grid max-w-xl gap-0 lg:max-w-none lg:grid-cols-3 lg:gap-10">
            {steps.map((item, index) => (
              <div
                key={item.number}
                className="relative flex gap-4 pb-8 text-start last:pb-0 sm:gap-5 lg:flex-col lg:items-center lg:gap-0 lg:pb-0 lg:text-center"
              >
                {/* Vertical connector (mobile / tablet only) */}
                {index !== steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 start-8 top-[72px] w-0 border-s-2 border-dashed border-blue-100 sm:start-10 sm:top-[88px] lg:hidden"
                  />
                ) : null}

                {/* Icon */}
                <div className="relative shrink-0">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#dfe8ff] shadow-lg sm:h-20 sm:w-20 lg:h-24 lg:w-24 lg:rounded-3xl">
                    <Image
                      src={item.icon}
                      width={55}
                      height={55}
                      alt={st(item.title)}
                      className="h-8 w-8 object-contain sm:h-10 sm:w-10 lg:h-[55px] lg:w-[55px]"
                    />
                  </div>

                  {/* Step Number */}
                  <div className="absolute -end-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-blue-100 bg-white text-xs font-bold text-blue-500 shadow-md lg:-end-2 lg:-top-2 lg:h-8 lg:w-8 lg:text-sm">
                    {item.number}
                  </div>
                </div>

                {/* Text */}
                <div className="min-w-0 flex-1 pt-0.5 sm:pt-1.5 lg:flex-none lg:pt-0">
                  <p className="text-[10px] font-bold tracking-[2px] text-blue-600 lg:mt-6 lg:text-[11px] lg:tracking-[3px]">
                    {st(item.step)}
                  </p>

                  <h3 className="mt-1 text-lg font-bold leading-snug text-gray-900 sm:text-xl lg:mt-2 lg:text-2xl">
                    {st(item.title)}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500 lg:mt-3 lg:max-w-sm">
                    {st(item.description)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>  
  );
}