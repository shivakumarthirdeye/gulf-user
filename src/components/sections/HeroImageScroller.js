"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const columnAImages = [
  "/images/img1.png",
  "/images/img3.png",
  "/images/img5.png",
];
const columnBImages = [
  "/images/img2.png",
  "/images/img4.png",
  "/images/img6.png",
];

const ScrollColumn = ({ images, direction = "up", speed = 22 }) => {
  const { st } = useLanguage();
  const looped = [...images, ...images]; // duplicate for seamless loop

  return (
    <div
      className="
        group relative h-full overflow-hidden
        [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]
        [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]
      "
    >
      <div
        className={`flex flex-col will-change-transform group-hover:[animation-play-state:paused] ${
          direction === "up" ? "animate-scroll-up" : "animate-scroll-down"
        }`}
        style={{ animationDuration: `${speed}s` }}
      >
        {looped.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="w-full shrink-0 pb-2 sm:pb-3 lg:pb-4"
          >
            <Image
              src={src}
              alt={st("Vehicle listed on GulfInCart")}
              width={800}
              height={600}
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 45vw, 260px"
              className="h-auto w-full rounded-lg object-contain sm:rounded-xl"
              priority={i < 2}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const HeroImageScroller = () => {
  return (
    <>
      {/* Mobile / tablet */}
      <div className="relative mt-6 h-64 w-full sm:h-80 lg:hidden">
        <div className="grid h-full grid-cols-2 gap-2 sm:gap-3">
          <ScrollColumn images={columnAImages} direction="up" speed={24} />
          <ScrollColumn images={columnBImages} direction="down" speed={28} />
        </div>
      </div>

      {/* Desktop */}
      <div className="absolute inset-y-4 end-2 hidden w-1/2 lg:block">
        <div className="grid h-full grid-cols-2 gap-4 ps-8 xl:ps-16">
          <ScrollColumn images={columnAImages} direction="up" speed={24} />
          <ScrollColumn images={columnBImages} direction="down" speed={28} />
        </div>
      </div>
    </>
  );
};

export default HeroImageScroller;
