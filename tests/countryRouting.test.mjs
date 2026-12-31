import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { COUNTRY_ROUTES, COUNTRY_CATEGORIES, countryHref, countryAlternates, getBrowseCountry, countryBrowseHref, getRouteCountry, stripCountryPrefix } from "../src/utils/countryRouting.js";

// Load the real server search/config/fetch modules, resolving the app's aliases.
const moduleCache = new Map();
async function moduleUrl(file) {
  const key = file.href;
  if (moduleCache.has(key)) return moduleCache.get(key);
  let source = await readFile(file, "utf8");
  for (const match of [...source.matchAll(/from ["']([^"']+)["']/g)]) {
    const specifier = match[1];
    if (!specifier.startsWith("@/") && !specifier.startsWith(".")) continue;
    let target = specifier.startsWith("@/") ? new URL(`../src/${specifier.slice(2)}`, import.meta.url) : new URL(specifier, file);
    if (!target.pathname.endsWith(".js")) target = new URL(`${target.href}.js`);
    source = source.replace(specifier, await moduleUrl(target));
  }
  const url = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
  moduleCache.set(key, url);
  return url;
}
const { getInitialSearchResult } = await import(await moduleUrl(new URL("../src/modules/search/searchApi.server.js", import.meta.url)));

test("browse navigation preserves country, query and language without duplicating detail URLs", () => {
  for (const { code } of COUNTRY_ROUTES) {
    assert.equal(countryHref("/search/cars?q=Toyota", code.toUpperCase(), "ar"), `/${code}/search/cars?q=Toyota&lang=ar`);
    assert.equal(countryHref("/", code), `/${code}`);
    assert.equal(stripCountryPrefix(`/${code}/search/cars`), "/search/cars");
    assert.equal(getRouteCountry(`/${code}`)?.code, code);
    assert.equal(countryHref("/listing/existing-id", code), "/listing/existing-id");
    assert.equal(countryHref("/seller/existing-id", code), "/seller/existing-id");
    assert.equal(countryHref("/profile", code), "/profile");
    assert.equal(countryHref("/sa/search/cars", code), "/sa/search/cars");
  }
  assert.equal(getRouteCountry("/xx/search/cars"), null);
  assert.equal(countryHref("https://example.com", "ae"), "https://example.com");
});

test("country canonicals retain only the selected language while alternates remain reciprocal", () => {
  for (const category of COUNTRY_CATEGORIES) for (const { code } of COUNTRY_ROUTES) for (const language of ["en", "ar"]) {
    const path = `/search/${category}`;
    const metadata = countryAlternates("https://example.test", path, language, code);
    assert.equal(metadata.canonical, `https://example.test/${code}${path}${language === "ar" ? "?lang=ar" : ""}`);
    assert.equal(metadata.languages[`${language}-${code.toUpperCase()}`], metadata.canonical);
    assert.deepEqual(metadata.languages, countryAlternates("https://example.test", path, "en", "ae").languages);
    assert.equal(metadata.languages["x-default"], `https://example.test/bh${path}`);
  }
});

test("Bahrain is the unprefixed browse fallback; country switches preserve language and filters", () => {
  for (const path of ["/", "/search", "/search/cars"]) assert.equal(getBrowseCountry(path).code, "bh");
  assert.equal(getBrowseCountry("/sa").code, "sa");
  assert.equal(getBrowseCountry("/bh/search/cars").code, "bh");
  for (const path of ["/profile", "/listing/id", "/about-us"]) assert.equal(getBrowseCountry(path), null);
  assert.equal(countryBrowseHref("/search/cars", "?lang=ar&q=Toyota&country=Bahrain&countryIso=BH&city=Manama&page=4", "SA"), "/sa/search/cars?lang=ar&q=Toyota");
  assert.equal(countryBrowseHref("/bh", "", "SA"), "/sa");
});

test("server search sends the URL country for every category and rejects conflicting query countries", async (t) => {
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(new URL(url));
    return Response.json({ data: { items: [{ id: "country-listing" }], pagination: { totalItems: 1 } } });
  });
  for (const country of COUNTRY_ROUTES) for (const category of COUNTRY_CATEGORIES) {
    const result = await getInitialSearchResult({ country, category, language: "en", searchParams: { country: "wrong country", countryIso: "XX", q: "Toyota", page: "2" } });
    const url = requests.at(-1);
    assert.equal(url.searchParams.get(category === "advertisement" ? "countryIso" : "country"), category === "advertisement" ? country.code.toUpperCase() : country.name);
    assert.equal(url.searchParams.get("lang"), "en");
    assert.equal(url.searchParams.get("page"), "2");
    assert.equal(url.searchParams.get("limit"), "24");
    assert.equal(url.searchParams.has("random"), false);
    assert.equal(url.searchParams.get(category === "advertisement" ? "search" : "q"), "Toyota");
    assert.equal(result.items[0].id, "country-listing");
    assert.ok(!url.toString().includes("wrong+country"));
  }
  await getInitialSearchResult({ country: COUNTRY_ROUTES[0], category: "cars", language: "ar", searchParams: { brand: "brand-id", minPrice: "100", lang: "en" } });
  assert.equal(requests.at(-1).searchParams.get("lang"), "ar");
  assert.equal(requests.at(-1).searchParams.get("brand"), "brand-id");
  assert.equal(requests.at(-1).searchParams.get("minPrice"), "100");
});

test("search API failures do not become successful empty pages", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  await assert.rejects(getInitialSearchResult({ category: "cars", language: "en" }), /Unable to load search results/);
});
