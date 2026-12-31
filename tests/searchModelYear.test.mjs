import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Resolve Next's @/ aliases so Node exercises the actual search configuration.
const source = (await readFile(new URL("../src/modules/search/search.config.js", import.meta.url), "utf8"))
  .replace(/from "@\/([^"]+)"/g, (_, path) =>
    `from "${new URL(`../src/${path}.js`, import.meta.url).href}"`);
const { searchCategories, CATEGORY_KEYS, buildCategorySearchHref } =
  await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

for (const category of [CATEGORY_KEYS.CARS, CATEGORY_KEYS.BIKES, CATEGORY_KEYS.COMMERCIAL, CATEGORY_KEYS.HEAVY, CATEGORY_KEYS.BUGGY, CATEGORY_KEYS.CARAVAN]) {
  test(`${category} search/category filter includes 2027 and matches the listing year limit`, () => {
    const filters = searchCategories[category].filterGroups.filter((group) => group.minKey === "minYear");
    assert.equal(filters.length, 1);
    const [filter] = filters;
    assert.equal(filter.kind, "range");
    assert.equal(filter.maxKey, "maxYear");
    assert.equal(filter.min, 1980);
    assert.equal(filter.max, new Date().getFullYear() + 1);
    assert.ok(filter.max >= 2027);
    assert.equal(filter.step, 1);
    assert.equal(filter.useGrouping, false);

    const url = new URL(buildCategorySearchHref(category, { minYear: 2027, maxYear: 2027 }), "https://example.com");
    assert.equal(url.searchParams.get("minYear"), "2027");
    assert.equal(url.searchParams.get("maxYear"), "2027");
    assert.match(url.pathname, /^\/search\//);
  });
}
