"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "@/components/common/CountryLink";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import SectionHeader from "@/components/sections/SectionHeader";
import { useLanguage } from "@/context/LanguageContext";
import { buildCategorySearchHref } from "@/modules/search/search.config";
import { getUiAssetUrl } from "@/utils/uiAssets";

const HOME_BODY_TYPE_IMAGE_BASE_URL = getUiAssetUrl("ui/home/body-type");

const getBodyTypeImageUrl = (fileName) =>
  `${HOME_BODY_TYPE_IMAGE_BASE_URL}/${String(fileName).trim().replace(/\.png$/i, ".webp")}`;

const categorySets = [
  {
    key: "cars",
    tabLabel: "Cars",
    itemLabel: "cars",
    title: "Explore Various Car Categories",
    description:
      "Browse thousands of verified vehicles across multiple categories from trusted sellers and dealers.",
    items: [
      { label: "SUV", type: "suv", image: getBodyTypeImageUrl("suv-car.webp") },
      { label: "Sedan", type: "sedan", image: getBodyTypeImageUrl("sedan.webp?v=2") },
      { label: "Hatchback", type: "hatchback", image: getBodyTypeImageUrl("hatchback-car.webp") },
      { label: "Pick-up", type: "pickup", image: getBodyTypeImageUrl("pickup-trucks.webp") },
      { label: "Crossover", type: "crossover", image: getBodyTypeImageUrl("crossover-car.webp") },
      { label: "Coupe", type: "coupe", image: getBodyTypeImageUrl("coupe-car.webp") },
      { label: "Convertible", type: "convertible", image: getBodyTypeImageUrl("convertible-car.webp") },
    ],
  },
  {
    key: "motorcycles",
    tabLabel: "Motorcycles",
    itemLabel: "motorcycles",
    title: "Explore Various Motorcycle Categories",
    description:
      "Find motorcycles by riding style, from everyday scooters to sport and touring categories.",
    items: [
      { label: "Cruiser", type: "cruiser", image: getBodyTypeImageUrl("cruiser.webp") },
      { label: "Sport Bike", type: "sport-bike", image: getBodyTypeImageUrl("sportbike.png") },
      { label: "Touring", type: "touring", image: getBodyTypeImageUrl("touring-bike.webp") },
      { label: "Adventure Bike", type: "adventure-bike", image: getBodyTypeImageUrl("adventure-bike.webp") },
      { label: "Scooter", type: "scooter", image: getBodyTypeImageUrl("scooter.png") },
      { label: "Naked Bike", type: "naked-bike", image: getBodyTypeImageUrl("nakedbike.png") },
    ],
  },
  {
    key: "commercial-vehicles",
    tabLabel: "Commercial Vehicles",
    itemLabel: "vehicles",
    title: "Explore Commercial Vehicle Categories",
    description:
      "Browse commercial stock by vehicle class for transport, delivery, fleet and business needs.",
    items: [
      { label: "Buses", type: "bus", image: getBodyTypeImageUrl("buses.webp") },
      { label: "Trucks", type: "truck", image: getBodyTypeImageUrl("trucks.webp") },
      { label: "Vans", type: "van", image: getBodyTypeImageUrl("vans.webp") },
      { label: "Pickup Trucks", type: "pickup", image: getBodyTypeImageUrl("pickup-trucks.webp") },
      { label: "Trailers", type: "trailer", image: getBodyTypeImageUrl("trailers.webp") },
      { label: "Box Trucks", type: "box-body", image: getBodyTypeImageUrl("box-trucks.webp") },
    ],
  },
  {
    key: "heavy-equipments",
    tabLabel: "Heavy Equipment",
    itemLabel: "equipment",
    title: "Explore Heavy Equipment Categories",
    description:
      "Search work-ready machinery by equipment type for construction, logistics and site operations.",
    items: [
      { label: "Excavator", type: "excavator", image: getBodyTypeImageUrl("he-excavator.webp") },
      { label: "Loader", type: "loader", image: getBodyTypeImageUrl("he-wheel-loader.webp") },
      { label: "Bulldozer", type: "bulldozer", image: getBodyTypeImageUrl("he-bulldozer.webp") },
      { label: "Backhoe Loader", type: "backhoe-loader", image: getBodyTypeImageUrl("he-backhoe-loader.webp") },
      { label: "Forklift", type: "forklift", image: getBodyTypeImageUrl("he-forklift.webp") },
      { label: "Crane", type: "crane", image: getBodyTypeImageUrl("he-mobile-crane.webp") },
    ],
  },
];

/*
 * Layout strategy
 * ---------------
 * Desktop (>= lg): the original 1262 x 380 desktop design is rendered on a
 * fixed "stage" and scaled down proportionally when the container is
 * narrower (laptops). At 1262px+ the scale is 1, i.e. identical to before.
 *
 * Tablet / mobile (< lg): the same horizontal arrangement (text left, blue
 * carousel right) on a compact stage that is scaled to the available width.
 * The category tabs sit above the stage at a fixed readable size and scroll
 * horizontally when all four do not fit.
 */
const DESKTOP_DESIGN_WIDTH = 1262;
const DESKTOP_DESIGN_HEIGHT = 380;
const COMPACT_DESIGN_WIDTH = 520;
const COMPACT_DESIGN_HEIGHT = 236;
const COMPACT_MAX_SCALE = 1.3;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const useMeasuredWidth = () => {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const update = () => setWidth(element.clientWidth);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
};

const createTypeHref = (categoryKey, type) =>
  buildCategorySearchHref(categoryKey, { type });

const CategoryTabs = ({ activeKey, onChange, st, variant }) => {
  const isCompact = variant === "compact";

  return (
    <div
      className={
        isCompact
          ? "scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          : "flex flex-wrap gap-2.5 pb-1 pl-2"
      }
    >
      {categorySets.map((category) => {
        const isActive = activeKey === category.key;

        return (
          <button
            key={category.key}
            type="button"
            onClick={() => onChange(category.key)}
            className={`shrink-0 whitespace-nowrap rounded-full text-[11px] font-semibold transition ${
              isCompact ? "h-8 px-3.5 sm:h-9 sm:px-5" : "h-9 px-5"
            } ${
              isActive
                ? "bg-[#2454ef] text-white shadow-[0_10px_20px_rgba(36,84,239,0.20)]"
                : "bg-[#eeeeef] text-[#171717] hover:bg-slate-200"
            }`}
          >
            {st(category.tabLabel)}
          </button>
        );
      })}
    </div>
  );
};

const Carousel = ({ category, typeCounts, variant }) => {
  const { st, isRtl } = useLanguage();
  const isCompact = variant === "compact";
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const viewportRef = useRef(null);
  const virtualIndexRef = useRef(0);
  const resetTimeoutRef = useRef(null);
  const touchResumeTimeoutRef = useRef(null);
  const itemCount = category.items.length;

  const carouselItems = useMemo(
    () => [...category.items, ...category.items],
    [category.items],
  );

  const getItemCount = useCallback(
    (type) => {
      const count = typeCounts?.[category.key]?.[type];
      return Number.isFinite(count) && count >= 0 ? count : null;
    },
    [typeCounts, category.key],
  );

  const getCardStep = useCallback(() => {
    const viewport = viewportRef.current;
    const cards = viewport?.querySelectorAll("[data-category-card]");

    if (!viewport || !cards?.length) return 0;
    if (cards.length > 1) {
      return cards[1].offsetLeft - cards[0].offsetLeft;
    }

    return (cards[0].getBoundingClientRect().width + 16) * (isRtl ? -1 : 1);
  }, [isRtl]);

  const scrollToVirtualIndex = useCallback(
    (index, behavior = "smooth") => {
      const viewport = viewportRef.current;
      const cardStep = getCardStep();

      if (!viewport || !cardStep) return;

      viewport.scrollTo({ left: cardStep * index, behavior });
      virtualIndexRef.current = index;
      setActiveIndex(index % itemCount);
    },
    [itemCount, getCardStep],
  );

  const move = useCallback(
    (direction) => {
      const viewport = viewportRef.current;
      // Both layouts are in the DOM; only the visible one should animate.
      if (!viewport || viewport.offsetParent === null) return;

      if (resetTimeoutRef.current) {
        window.clearTimeout(resetTimeoutRef.current);
      }

      if (direction < 0 && virtualIndexRef.current === 0) {
        scrollToVirtualIndex(itemCount, "auto");
      }

      const nextIndex = virtualIndexRef.current + direction;
      scrollToVirtualIndex(nextIndex, "smooth");

      if (nextIndex >= itemCount) {
        resetTimeoutRef.current = window.setTimeout(() => {
          scrollToVirtualIndex(nextIndex - itemCount, "auto");
        }, 520);
      }
    },
    [itemCount, scrollToVirtualIndex],
  );

  // Auto-scroll: hover / touch pe paused rehta hai, hatne pe wapas start hota hai.
  useEffect(() => {
    if (isPaused) return undefined;

    const intervalId = window.setInterval(() => {
      move(1);
    }, 2600);

    return () => window.clearInterval(intervalId);
  }, [move, isPaused]);

  // Unmount cleanup (separate, taaki pause ke time loop-reset timeout cancel na ho)
  useEffect(
    () => () => {
      if (resetTimeoutRef.current) window.clearTimeout(resetTimeoutRef.current);
      if (touchResumeTimeoutRef.current)
        window.clearTimeout(touchResumeTimeoutRef.current);
    },
    [],
  );

  const handlePointerEnter = (event) => {
    if (event.pointerType === "mouse") setIsPaused(true);
  };

  const handlePointerLeave = (event) => {
    if (event.pointerType === "mouse") setIsPaused(false);
  };

  const handleTouchStart = () => {
    if (touchResumeTimeoutRef.current) {
      window.clearTimeout(touchResumeTimeoutRef.current);
    }
    setIsPaused(true);
  };

  const handleTouchEnd = () => {
    if (touchResumeTimeoutRef.current) {
      window.clearTimeout(touchResumeTimeoutRef.current);
    }
    // Touch ke baad thodi der ruk kar auto-scroll resume
    touchResumeTimeoutRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 3000);
  };

  return (
    <div
      className="absolute inset-0"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        ref={viewportRef}
        className={
          isCompact
            ? "scrollbar-none absolute -start-[56px] end-0 top-5 flex snap-x gap-3 overflow-x-auto pe-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-start-[80px] sm:top-6 sm:gap-4"
            : "scrollbar-none absolute -start-[106px] top-[78px] flex w-[760px] snap-x gap-4 overflow-x-auto pb-4"
        }
      >
        {carouselItems.map((item, index) => (
          <Link
            key={`${category.key}-${item.type}-${index}`}
            href={createTypeHref(category.key, item.type)}
            data-category-card
            className={`category-type-card group flex shrink-0 snap-start flex-col items-center justify-center bg-white text-center transition ${
              isCompact
                ? "h-[142px] w-[128px] rounded-[10px] px-3 py-4 shadow-[0_4px_8px_rgba(15,23,42,0.28)] sm:h-[153px] sm:w-[154px]"
                : "h-[153px] w-[154px] rounded-[10px] px-3 py-4 shadow-[0_4px_8px_rgba(15,23,42,0.28)] hover:-translate-y-1 hover:shadow-[0_10px_18px_rgba(15,23,42,0.25)]"
            }`}
          >
            <span
              className={`relative block w-full ${
                isCompact ? "h-[62px] sm:h-[72px]" : "h-[72px]"
              }`}
            >
              <Image
                src={item.image}
                alt={st(item.label)}
                fill
                sizes={isCompact ? "(min-width: 640px) 154px, 128px" : "154px"}
                className="object-contain transition duration-300 group-hover:scale-105"
              />
            </span>
            <span
              className={`mt-3 font-bold leading-none text-[#111111] ${
                isCompact ? "text-[15px] sm:text-[16px]" : "text-[16px]"
              }`}
            >
              {st(item.label)}
            </span>
            {getItemCount(item.type) !== null && (
              <span className="mt-2 text-xs font-normal text-[#596171]">
                {getItemCount(item.type)} {st(category.itemLabel)}
              </span>
            )}
          </Link>
        ))}
      </div>

      <div
        className={`absolute flex items-center justify-center ${
          isCompact ? "bottom-[22px] right-4 sm:right-6" : "bottom-[20px] right-[66px]"
        }`}
      >
        <button
          type="button"
          onClick={() => move(-1)}
          className="flex h-8 w-8 items-center justify-center text-white/90 hover:text-white"
          aria-label={st("Previous category")}
        >
          <ChevronLeft size={20} fill="currentColor" />
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          className="flex h-8 w-8 items-center justify-center text-white/90 hover:text-white"
          aria-label={st("Next category")}
        >
          <ChevronRight size={20} fill="currentColor" />
        </button>
      </div>

      <div
        className={`absolute flex gap-1.5 ${
          isCompact ? "bottom-[22px] right-4 sm:right-6" : "bottom-[20px] right-[66px]"
        }`}
      >
        {category.items.slice(0, 4).map((item, index) => (
          <span
            key={item.type}
            className={`h-[5px] w-[5px] rounded-full ${
              index === activeIndex % 4 ? "bg-white" : "bg-white/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

const CategoryTypeExplorer = ({ typeCounts = {} }) => {
  const { st } = useLanguage();
  const [activeKey, setActiveKey] = useState(categorySets[0].key);
  const [desktopRef, desktopWidth] = useMeasuredWidth();
  const [compactRef, compactWidth] = useMeasuredWidth();

  const activeCategory = useMemo(
    () =>
      categorySets.find((category) => category.key === activeKey) ||
      categorySets[0],
    [activeKey],
  );

  // Desktop stage: identical to the original design at >= 1262px, scaled below.
  const desktopScale = desktopWidth
    ? Math.min(1, desktopWidth / DESKTOP_DESIGN_WIDTH)
    : 1;
  const desktopStageWidth = Math.max(DESKTOP_DESIGN_WIDTH, desktopWidth);

  // Compact stage: scaled to the available width (tablet scales up a little).
  const compactScale = compactWidth
    ? Math.min(COMPACT_MAX_SCALE, compactWidth / COMPACT_DESIGN_WIDTH)
    : 1;
  const compactStageWidth = compactWidth
    ? compactWidth / compactScale
    : COMPACT_DESIGN_WIDTH;

  return (
    <section className="site-container mt-8">
      {/* ===================== Laptop / Desktop (>= lg) ===================== */}
      <div
        ref={desktopRef}
        className="hidden w-full overflow-hidden rounded-[4px] lg:block"
        style={{
          height: DESKTOP_DESIGN_HEIGHT * desktopScale,
          visibility: desktopWidth ? "visible" : "hidden",
        }}
      >
        <div
          className="overflow-hidden rounded-[4px] bg-[#fbfbfd] px-[68px] py-[34px]"
          style={{
            width: desktopStageWidth,
            height: DESKTOP_DESIGN_HEIGHT,
            transform: `scale(${desktopScale})`,
            transformOrigin: "top left",
          }}
        >
          <div className="relative h-full">
            <CategoryTabs
              activeKey={activeKey}
              onChange={setActiveKey}
              st={st}
              variant="desktop"
            />

            <div className="absolute left-0 top-[68px] z-10 w-[520px]">
              <SectionHeader
                eyebrow={st("Popular Categories")}
                title={st(activeCategory.title)}
                description={st(activeCategory.description)}
                className="mb-0"
              />
            </div>

            <div className="absolute left-[680px] top-9 h-[291px] w-[640px] rounded-l-[10px] bg-[#2454ef]">
              <Carousel
                key={`desktop-${activeCategory.key}`}
                category={activeCategory}
                typeCounts={typeCounts}
                variant="desktop"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ===================== Tablet / Mobile (< lg) ===================== */}
      <div className="overflow-hidden rounded-[6px] bg-[#fbfbfd] p-3 sm:p-5 lg:hidden">
  <CategoryTabs
    activeKey={activeKey}
    onChange={setActiveKey}
    st={st}
    variant="compact"
  />

  {/* Text on top */}
  <div className="mt-4 px-1">
    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2454ef]">
      {st("Popular Categories")}
    </span>
    <h2 className="mt-1.5 text-[22px] font-bold leading-[1.2] text-[#0f172a] sm:text-[28px]">
      {st(activeCategory.title)}
    </h2>
    <p className="mt-2 max-w-[560px] text-[13px] leading-[19px] text-slate-500 sm:text-[14px] sm:leading-[22px]">
      {st(activeCategory.description)}
    </p>
  </div>

  {/* Blue carousel below */}
  <div className="relative -mr-3 mt-5 h-[220px] sm:-mr-5 sm:h-[240px]">
  <div className="absolute inset-y-0 left-[56px] right-0 rounded-l-[10px] bg-[#2454ef] sm:left-[80px]">
    <Carousel
      key={`compact-${activeCategory.key}`}
      category={activeCategory}
      typeCounts={typeCounts}
      variant="compact"
    />
  </div>
</div>
</div>
    </section>
  );
};

export default CategoryTypeExplorer;
