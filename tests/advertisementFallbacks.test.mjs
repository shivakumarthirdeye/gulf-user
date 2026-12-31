import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Node does not resolve Next's @ alias. Load the real modules using data URLs.
const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const uiAssets = await readFile(new URL("../src/utils/uiAssets.js", import.meta.url), "utf8");
const source = await readFile(new URL("../src/modules/advertisement/advertisementFallbacks.js", import.meta.url), "utf8");
const { getAdvertisementFallbackAds, getAdsWithFallbacks, getFallbackAdsForCategory, isFallbackAdvertisement, ADVERTISEMENT_CREATE_URL } =
  await import(moduleUrl(source.replace("@/utils/uiAssets", moduleUrl(uiAssets))));
const groups = { "home-page-banner": 8, "listing-banner": 8, "small-ad-banner": 7 };

test("all fallback creatives pair the same numbered design across three devices", async () => {
  const localAssetUrls = [];
  const urls = new Set();
  for (const [group, count] of Object.entries(groups)) {
    const ads = getAdvertisementFallbackAds(group);
    assert.equal(ads.length, count);
    for (const [index, ad] of ads.entries()) {
      assert.ok(isFallbackAdvertisement(ad));
      assert.equal(ad.redirectTo, ADVERTISEMENT_CREATE_URL);
      for (const device of ["desktop", "tablet", "mobile"]) {
        const url = ad.creatives[device].url;
        if (group === "home-page-banner" && index === 0) {
          assert.match(url, new RegExp(`^/images/home-ad-${device}-[a-f0-9]{12}\\.webp$`));
          localAssetUrls.push(url);
        } else {
          const extension = group === "small-ad-banner" && device === "mobile" ? "png" : "webp";
          assert.ok(url.endsWith(`/ui/advertisement-fallbacks/${group}/${device}/${index + 1}.${extension}`));
        }
        assert.ok(!urls.has(url), `Duplicate URL: ${url}`);
        urls.add(url);
      }
    }
  }
  assert.equal(urls.size, 69);
  for (const asset of localAssetUrls) {
    const bytes = await readFile(new URL(`../public${asset}`, import.meta.url));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  }
});

test("empty and unusable ad results expose the entire fallback pool", () => {
  for (const [group, count] of Object.entries(groups)) {
    assert.equal(getAdsWithFallbacks([], group, 4).length, count);
    assert.equal(getAdsWithFallbacks([null, {}, { creatives: {} }], group, 4).length, count);
  }
});

test("pre-generated fallback pools retain all listing and small-ad designs", () => {
  for (const group of ["listing-banner", "small-ad-banner"]) {
    const pool = getAdsWithFallbacks(getAdvertisementFallbackAds(group), group, 4);
    assert.equal(pool.length, groups[group]);
    const visited = Array.from({ length: 10 }, (_, index) => pool[index % pool.length].id);
    assert.equal(new Set(visited).size, groups[group]);
    assert.equal(visited[4], `fallback-${group}-5`);
    assert.equal(visited[groups[group]], `fallback-${group}-1`);
  }
});

test("paid ads retain priority and their four-ad limit", () => {
  const ads = Array.from({ length: 6 }, (_, index) => ({ _id: `paid-${index}`, creatives: { desktop: { url: `https://example.com/${index}.webp` } } }));
  const selected = getAdsWithFallbacks(ads, "listing-banner", 4);
  assert.deepEqual(selected, ads.slice(0, 4));
  assert.ok(selected.every((ad) => !isFallbackAdvertisement(ad)));
  assert.deepEqual(getAdsWithFallbacks(ads.slice(0, 1), "listing-banner"), ads.slice(0, 1));
});

test("category lookup and explicit limits remain compatible", () => {
  assert.equal(getFallbackAdsForCategory("HOME_PAGE_BANNER").length, 8);
  assert.equal(getFallbackAdsForCategory("LISTING_BANNER").length, 8);
  assert.equal(getFallbackAdsForCategory("SMALL_ADVERTISEMENT_SPACE").length, 7);
  assert.equal(getAdvertisementFallbackAds("listing-banner", 2).length, 2);
  assert.deepEqual(getFallbackAdsForCategory("UNKNOWN"), []);
});
