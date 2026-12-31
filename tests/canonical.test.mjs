import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cleanCanonicalUrl, countryAlternates, isPrivateSeoPath, listingHref } from "../src/utils/countryRouting.js";

test("canonical URLs drop every query and fragment while preserving route identity", () => {
  for (const path of ["/", "/about-us", "/ae", "/sa/search/cars", "/listing/toyota-123", "/seller/dealer-123", "/profile/wallet"]) {
    for (const suffix of ["", "?lang=ar", "?lang=ar&page=2&q=Toyota&utm_source=email", "#details", "?filter=used#results"]) {
      assert.equal(cleanCanonicalUrl("https://example.test/", path + suffix), `https://example.test${path}`);
    }
  }
  assert.equal(new URL(cleanCanonicalUrl("https://example.test", "//other.test/path?x=1")).origin, "https://example.test");
  for (const origin of ["https://gulfincart.com", "https://www.gulfincart.com"]) {
    assert.equal(cleanCanonicalUrl(origin, "/sa/search/cars?q=Toyota#results", "ar"), "https://www.gulfincart.com/sa/search/cars?lang=ar");
  }
});

test("home and unprefixed canonical URLs are clean in both languages", () => {
  for (const language of ["en", "ar"]) {
    const suffix = language === "ar" ? "?lang=ar" : "";
    assert.equal(countryAlternates("https://example.test", "/", language, "ae").canonical, `https://example.test/ae${suffix}`);
    assert.equal(countryAlternates("https://example.test", "/search", language).canonical, `https://example.test/bh/search${suffix}`);
  }
});

test("listing links preserve the slug, extra query parameters and fragment when switching language", () => {
  const path = "/listing/porsche-cayenne-123";
  assert.equal(listingHref(path, "ar"), `${path}?lang=ar`);
  assert.equal(listingHref(`${path}?lang=en&source=search#photos`, "ar"), `${path}?lang=ar&source=search#photos`);
  assert.equal(listingHref(`${path}?lang=ar#photos`, "en"), `${path}#photos`);
  assert.equal(listingHref("/seller/dealer-123", "ar"), "/seller/dealer-123");
  assert.equal(listingHref("https://example.test/listing/porsche-cayenne-123", "ar"), "https://example.test/listing/porsche-cayenne-123");
});

test("proxy replaces forged pathname context with the actual route", async () => {
  const source = (await readFile(new URL("../src/proxy.js", import.meta.url), "utf8"))
    .replace('from "next/server"', `from "data:text/javascript,export const NextResponse = { next: (options) => options };"`)
    .replace('from "./config/contentSecurityPolicy.js"', `from "${new URL("../src/config/contentSecurityPolicy.js", import.meta.url).href}"`)
    .replace('from "./utils/countryRouting"', `from "${new URL("../src/utils/countryRouting.js", import.meta.url).href}"`);
  const { proxy } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const result = proxy({
    headers: new Headers({ "x-gic-pathname": "/forged?lang=ar" }),
    nextUrl: new URL("https://example.test/about-us?lang=ar&utm_source=email"),
  });
  assert.equal(result.request.headers.get("x-gic-pathname"), "/about-us");
  const policy = result.headers["Content-Security-Policy"];
  assert.equal(policy, result.request.headers.get("Content-Security-Policy"));
  assert.match(policy, /script-src 'self' 'nonce-[A-Za-z0-9+/]{22}==' 'strict-dynamic'/);
  assert.notEqual(policy, proxy({
    headers: new Headers({ "Content-Security-Policy": policy }),
    nextUrl: new URL("https://example.test/about-us"),
  }).headers["Content-Security-Policy"]);
  assert.equal(result.headers["Cache-Control"], "private, no-store");
  for (const [suffix, language, cookie] of [["", "en", "ar"], ["?lang=ar", "ar", "en"]]) {
    const { request } = proxy({
      headers: new Headers({ "x-gic-language": cookie, cookie: `gic_language=${cookie}` }),
      nextUrl: new URL(`https://example.test/listing/porsche-cayenne-123${suffix}`),
    });
    assert.equal(request.headers.get("x-gic-language"), language);
    assert.equal(request.headers.get("x-gic-country"), null);
  }
});

test("root metadata generates a canonical fallback for the requested route", async () => {
  const source = await readFile(new URL("../src/app/layout.js", import.meta.url), "utf8");
  const metadataFunction = source.slice(source.indexOf("export async function generateMetadata()"), source.indexOf("export default async function RootLayout"));
  const createMetadata = new Function("getServerTranslator", "getPublicSeoSettingServer", "headers", "SITE_URL", "cleanCanonicalUrl", "isPrivateSeoPath", `${metadataFunction.replace("export ", "")}; return generateMetadata;`);
  for (const pathname of ["/about-us", "/faq", "/login", "/register", "/verify-email", "/profile/wallet", "/payment/tap/return", "/bulk-listing/add-vehicle", "/saved", "/compare", "/my-listings", "/list-a-vehicle", "/become-a-dealer/setup", "/bh/profile", "/become-a-dealer", "/sa/search/cars"]) {
    const generateMetadata = createMetadata(async () => (text) => text, async () => null, async () => new Headers({ "x-gic-pathname": pathname }), "https://example.test", cleanCanonicalUrl, isPrivateSeoPath);
    const metadata = await generateMetadata();
    assert.equal(metadata.alternates.canonical, `https://example.test${pathname}`);
    assert.equal(metadata.title, "GulfInCart");
    const privatePage = !["/about-us", "/faq", "/become-a-dealer", "/sa/search/cars"].includes(pathname);
    assert.deepEqual(metadata.robots, privatePage ? { index: false, follow: true } : undefined);
  }
});

test("www redirect preserves the route and delegates query preservation to Next", async () => {
  const { default: config } = await import("../next.config.mjs");
  assert.deepEqual(await config.redirects(), [{ source: "/:path*", has: [{ type: "host", value: "gulfincart.com" }], destination: "https://www.gulfincart.com/:path*", permanent: true }]);
});
