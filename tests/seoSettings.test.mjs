import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const asModule = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const cache = new Map();
async function load(file) {
  if (cache.has(file.href)) return cache.get(file.href);
  let source = await readFile(file, "utf8");
  const replacements = {
    react: asModule("export const cache = (fn) => fn;"),
    "next/headers": asModule("export const headers = async () => globalThis.seoTestHeaders;"),
    "next/server": asModule("export const NextResponse = { next: (options) => options }"),
    "@/i18n/serverLanguage": asModule("export const getServerLanguage = async () => globalThis.seoTestLanguage || 'en';"),
    "@/config/env": asModule("export const API_BASE_URL = 'https://api.example.test/api/v1';"),
  };
  for (const match of [...source.matchAll(/from ["']([^"']+)["']/g)]) {
    const specifier = match[1];
    let url = replacements[specifier];
    if (!url && (specifier.startsWith("@/") || specifier.startsWith("."))) {
      let target = specifier.startsWith("@/") ? new URL(`../src/${specifier.slice(2)}`, import.meta.url) : new URL(specifier, file);
      if (!target.pathname.endsWith(".js")) target = new URL(`${target.href}.js`);
      url = await load(target);
    }
    if (url) source = source.replace(specifier, url);
  }
  const url = asModule(source);
  cache.set(file.href, url);
  return url;
}
const { getPublicSeoSettingServer } = await import(await load(new URL("../src/modules/seo/api/seoApi.server.js", import.meta.url)));
const { proxy } = await import(await load(new URL("../src/proxy.js", import.meta.url)));

test("every SEO page type passes country and language explicitly without caching admin edits", async (t) => {
  globalThis.seoTestHeaders = new Headers({ "x-gic-country": "sa", Cookie: "serviceLocation=AE" });
  globalThis.seoTestLanguage = "ar";
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push(new URL(url));
    assert.equal(options.cache, "no-store");
    return Response.json({ data: { metaTitle: "Saudi configured title", schemaType: "WebSite" } });
  });
  for (const page of ["homepage", "categoryCars", "categoryMotorcycles", "categoryCommercialVehicles", "categoryHeavyEquipment", "categoryBuggies", "categoryCaravans", "categorySpecialNumber", "categoryShowroomDealer", "categoryAdvertisement", "vehicle", "dealerProfile", "footer"]) {
    assert.equal((await getPublicSeoSettingServer(page)).metaTitle, "Saudi configured title");
    assert.equal(requests.at(-1).searchParams.get("countryIso"), "SA");
    assert.equal(requests.at(-1).searchParams.get("lang"), "ar");
    assert.equal(requests.at(-1).pathname, `/api/v1/seo/${page}`);
  }
  await getPublicSeoSettingServer("homepage", "United Arab Emirates");
  assert.equal(requests.at(-1).searchParams.get("countryIso"), "AE");
  await getPublicSeoSettingServer("homepage", "");
  assert.equal(requests.at(-1).searchParams.has("countryIso"), false);
});

test("listing and seller SEO use the content country, and global URLs ignore location cookies", async (t) => {
  globalThis.seoTestLanguage = "en";
  const requests = [];
  t.mock.method(globalThis, "fetch", async (input) => {
    const url = new URL(input);
    requests.push(url);
    if (url.pathname.includes("/vehicle-listings/public/")) return Response.json({ data: { location: { country: "United Arab Emirates" } } });
    if (url.pathname.includes("/vehicle-listings/sellers/")) return Response.json({ data: { seller: { countryIso: "Bahrain" } } });
    return Response.json({ data: { metaTitle: "configured" } });
  });
  for (const [resource, country] of [["/listing/test-id", "AE"], ["/seller/test-id", "BH"]]) {
    globalThis.seoTestHeaders = new Headers({ "x-gic-seo-resource": resource, Cookie: "serviceLocation=SA" });
    await getPublicSeoSettingServer("footer");
    assert.equal(requests.at(-1).searchParams.get("countryIso"), country);
  }
  globalThis.seoTestHeaders = new Headers({ Cookie: "serviceLocation=SA" });
  await getPublicSeoSettingServer("footer");
  assert.equal(requests.at(-1).searchParams.has("countryIso"), false);
});

test("the proxy replaces spoofed SEO resource and country context with URL context", () => {
  for (const [path, expectedCountry, expectedResource] of [["/", "bh", null], ["/search/cars", "bh", null], ["/bh", "bh", null], ["/sa/search/cars", "sa", null], ["/listing/car-id", null, "/listing/car-id"], ["/seller/dealer-id", null, "/seller/dealer-id"], ["/about-us", null, null]]) {
    const result = proxy({ nextUrl: new URL(`https://example.test${path}`), headers: new Headers({ "x-gic-country": "ae", "x-gic-seo-resource": "/seller/spoofed" }) });
    assert.equal(result.request.headers.get("x-gic-country"), expectedCountry);
    assert.equal(result.request.headers.get("x-gic-seo-resource"), expectedResource);
  }
});
