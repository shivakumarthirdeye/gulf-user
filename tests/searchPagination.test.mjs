import assert from "node:assert/strict";
import test from "node:test";
import { getSearchListingGrid } from "../src/modules/search/listingGrid.js";
import {
  SEARCH_PAGE_SIZE,
  getSearchFilters,
  getVisibleSearchPages,
  parseSearchPage,
  searchPageAlternates,
  searchPageHref,
} from "../src/modules/search/pagination.js";

test("search accepts only canonical, safely pageable positive integers", () => {
  assert.equal(parseSearchPage(undefined), 1);
  assert.equal(parseSearchPage("1"), 1);
  assert.equal(parseSearchPage("25"), 25);
  for (const malformed of ["", "0", "-1", "01", "2.5", "1e3", "2 ", "9007199254740991", ["2", "3"]]) {
    assert.equal(parseSearchPage(malformed), null);
  }
});

test("pagination keeps result filters and language and uses a clean page-one URL", () => {
  const filters = getSearchFilters({
    q: "Toyota & Lexus",
    sort: "views",
    city: "Dubai",
    country: "Bahrain",
    page: "2",
    lang: "ar",
    limit: "100",
    utm_source: "newsletter",
  });
  assert.equal(
    searchPageHref("/ae/search/cars", filters, 1, "ar"),
    "/ae/search/cars?city=Dubai&q=Toyota+%26+Lexus&sort=views&lang=ar",
  );
  assert.equal(
    searchPageHref("/ae/search/cars", filters, 3, "en"),
    "/ae/search/cars?city=Dubai&q=Toyota+%26+Lexus&sort=views&page=3",
  );
});

test("paginated canonicals and language alternates identify the same inventory page", () => {
  const site = "https://gulfincart.com/";
  const path = "/search/cars";
  const empty = new URLSearchParams();
  assert.equal(
    searchPageAlternates(site, path, "ae", "en", 1, empty).canonical,
    "https://www.gulfincart.com/ae/search/cars",
  );
  assert.deepEqual(searchPageAlternates(site, path, "ae", "ar", 2, empty), {
    canonical: "https://www.gulfincart.com/ae/search/cars?page=2&lang=ar",
    languages: {
      "en-AE": "https://www.gulfincart.com/ae/search/cars?page=2",
      "ar-AE": "https://www.gulfincart.com/ae/search/cars?page=2&lang=ar",
    },
  });
  assert.deepEqual(searchPageAlternates(site, path, "ae", "en", 2, getSearchFilters({ q: "Toyota" })), {
    canonical: "https://www.gulfincart.com/ae/search/cars?q=Toyota&page=2",
  });
});

test("numbered controls link to both ends and pages around the current page", () => {
  assert.deepEqual(getVisibleSearchPages(1, 2), [1, 2]);
  assert.deepEqual(getVisibleSearchPages(1, 20), [1, 2, 3, 20]);
  assert.deepEqual(getVisibleSearchPages(10, 20), [1, 9, 10, 11, 20]);
  assert.deepEqual(getVisibleSearchPages(20, 20), [1, 18, 19, 20]);
});

test("full listing pages have complete rows with inline ads at every breakpoint", () => {
  const { items } = getSearchListingGrid(SEARCH_PAGE_SIZE, new Set([4, 10, 17, 23]));
  assert.deepEqual(
    items.filter(({ type }) => type === "listing").map(({ index }) => index),
    Array.from({ length: 24 }, (_, index) => index),
  );

  for (const [columns, display, expectedAds] of [
    [2, "max-md:block", 4],
    [3, "md:max-lg:block", 3],
    [4, "lg:block", 4],
  ]) {
    let cards = 0;
    let ads = 0;
    const cardTypes = [];
    for (const item of items) {
      if (item.type === "listing") {
        cards += 1;
        cardTypes.push(item.type);
      }
      if (item.className === undefined) continue;
      if (item.className && !item.className.split(" ").includes(display)) continue;
      if (item.type === "small-ad") {
        cards += 1;
        ads += 1;
        cardTypes.push(item.type);
      } else {
        assert.equal(cards % (columns * 3), 0);
      }
    }
    assert.equal(ads, expectedAds);
    assert.equal(cards % columns, 0);
    assert.deepEqual(cardTypes.slice(-columns), Array(columns).fill("listing"));
  }
});

test("partial listing pages keep their remaining cards", () => {
  const { items } = getSearchListingGrid(5, new Set([4]));
  assert.deepEqual(items.filter(({ type }) => type === "listing").map(({ index }) => index), [0, 1, 2, 3, 4]);
});
