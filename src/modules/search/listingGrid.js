import { SEARCH_PAGE_SIZE } from "./pagination.js";

const breakpoints = [
  { columns: 2, display: "max-md:block" },
  { columns: 3, display: "md:max-lg:block" },
  { columns: 4, display: "lg:block" },
];

export function getSearchListingGrid(listingCount, smallAdSlots = new Set()) {
  const adSlots = [...smallAdSlots]
    .filter((slot) => Number.isInteger(slot) && slot > 0 && slot <= listingCount)
    .sort((left, right) => left - right);
  const lastAdPosition = listingCount === SEARCH_PAGE_SIZE
    ? listingCount - breakpoints.at(-1).columns
    : listingCount;
  const viewports = breakpoints.map(({ columns, display }) => {
    const spareCards = (listingCount + adSlots.length) % columns;
    // Trim ad slots when the listings and remaining ads can fill the row.
    const adCount = spareCards <= adSlots.length ? adSlots.length - spareCards : adSlots.length;
    return { display, adCount, bannerInterval: columns * 3, cards: 0 };
  });
  const items = [];

  const addCard = (card, visibleIn) => {
    items.push(card);
    for (const viewport of visibleIn) {
      viewport.cards += 1;
      if (viewport.cards % viewport.bannerInterval === 0) {
        items.push({
          type: "banner",
          key: `banner-${viewport.display}-${viewport.cards}`,
          index: viewport.cards / viewport.bannerInterval - 1,
          className: `hidden ${viewport.display}`,
        });
      }
    }
  };

  let adIndex = 0;
  for (let index = 0; index < listingCount; index += 1) {
    addCard({ type: "listing", key: `listing-${index}`, index }, viewports);
    // Keep the final full row for vehicles at every breakpoint.
    while (adIndex < adSlots.length && Math.min(adSlots[adIndex], lastAdPosition) === index + 1) {
      const visibleIn = viewports.filter(({ adCount }) => adIndex < adCount);
      const originalIndex = adSlots[adIndex] - 1;
      adIndex += 1;
      if (!visibleIn.length) continue;

      addCard({
        type: "small-ad",
        key: `small-ad-${originalIndex}`,
        index: originalIndex,
        className: visibleIn.length === viewports.length
          ? ""
          : `hidden ${visibleIn.map(({ display }) => display).join(" ")}`,
      }, visibleIn);
    }
  }

  const desktop = viewports.at(-1);
  return { items, hasDesktopBanner: desktop.cards >= desktop.bannerInterval };
}
