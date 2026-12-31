"use client";

/* eslint-disable @next/next/no-img-element -- The slides already use prepared WebP assets. */
import { useEffect, useState } from "react";

import { getUiAssetUrl } from "@/utils/uiAssets";
const transitions = ["fade", "slide-left", "zoom", "slide-up"];

const homeHeroSlides = [
  {
    src: getUiAssetUrl("ui/user-home-hero.webp"),
    transition: transitions[0],
  },
  {
    src: getUiAssetUrl("ui/user-home-hero-1.webp"),
    transition: transitions[0],
  },
  {
    src: getUiAssetUrl("ui/user-home-hero-2.webp"),
    transition: transitions[0],
  },
  {
    src: getUiAssetUrl("ui/user-home-hero-3.webp"),
    transition: transitions[0],
  },
  {
    src: getUiAssetUrl("ui/user-home-hero-4.webp"),
    transition: transitions[0],
  },
];

const SLIDE_INTERVAL_MS = 5000;
const firstSlideSources = `/images/home-hero-768.webp 768w, /images/home-hero-1280.webp 1280w, /images/home-hero-1920.webp 1920w, ${homeHeroSlides[0].src} 3786w`;
const firstSlideSizes =
  "(min-width: 1520px) 1440px, (min-width: 1024px) calc(100vw - 80px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

const HomeHeroSlider = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((currentIndex) => {
        setPreviousIndex(currentIndex);
        return (currentIndex + 1) % homeHeroSlides.length;
      });
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const activeSlide = homeHeroSlides[activeIndex];
  const previousSlide =
    previousIndex === null ? null : homeHeroSlides[previousIndex];

  return (
    <div aria-hidden="true" className="absolute inset-0">
      {previousSlide && (
        <img
          className="gic-home-hero-slide gic-home-hero-slide--previous h-full w-full object-cover"
          src={previousSlide.src}
          srcSet={previousIndex === 0 ? firstSlideSources : undefined}
          sizes={previousIndex === 0 ? firstSlideSizes : undefined}
          alt=""
        />
      )}

      <img
        key={activeSlide.src}
        className={`gic-home-hero-slide gic-home-hero-slide--active h-full w-full object-cover ${
          previousSlide ? `gic-home-hero-slide--${activeSlide.transition}` : ""
        }`}
        src={activeSlide.src}
        srcSet={activeIndex === 0 ? firstSlideSources : undefined}
        sizes={activeIndex === 0 ? firstSlideSizes : undefined}
        fetchPriority={activeIndex === 0 && previousIndex === null ? "high" : undefined}
        alt=""
      />

      <div className="absolute inset-0 z-[2] bg-black/40" />
    </div>
  );
};

export default HomeHeroSlider;
