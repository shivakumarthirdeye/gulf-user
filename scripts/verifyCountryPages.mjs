// Crawler checks against the actual Next server with a deterministic API fixture.
// Run: node scripts/verifyCountryPages.mjs [--home-stats-only]
import assert from "node:assert/strict";
import { createServer, get as httpGet } from "node:http";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), "gic-country-qa-"));
const fontResponses = join(temporaryDirectory, "fonts.cjs");
await writeFile(fontResponses, `module.exports = ${JSON.stringify({
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap": "@font-face { font-family: 'Inter'; src: local('Arial'); font-style: normal; font-weight: 100 900; }",
  "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap": "@font-face { font-family: 'Poppins'; src: local('Arial'); font-style: normal; font-weight: 100 900; }",
})};`);
const requests = [];
const dealerPath = "/seller/hamad-89-cars-bahrain-012345678901234567890124";
const sitemapListings = process.env.SITEMAP_QA_OVERFLOW === "1"
  ? Array.from({ length: 98001 }, (_, id) => ({ path: `/listing/sitemap-fixture-${id}` }))
  : [];
const api = createServer((request, response) => {
  const url = new URL(request.url, "http://fixture.invalid");
  requests.push(url);
  if (url.pathname.endsWith("/missing-000000000000000000000001")) {
    response.writeHead(404).end();
    return;
  }
  const country = url.searchParams.get("country") || "Global";
  let data = [];
  if (url.pathname.includes("/seo/")) {
    const page = url.pathname.split("/").at(-1);
    const scope = url.searchParams.get("countryIso") || "GLOBAL";
    data = { metaTitle: `${scope} ${page} title`, metaDescription: `${scope} ${page} description`, keywords: `${scope} keywords`, schemaType: page === "footer" || page === "homepage" ? "WebSite or Organization" : page === "dealerProfile" ? "" : "CollectionPage" };
  }
  else if (url.pathname.includes("/vehicle-listings/public/")) data = {
    id: "012345678901234567890123", canonicalPath: "/listing/crawler-fixture-012345678901234567890123",
    listingType: "SALE", condition: "USED", vehicleInfo: { brand: { name: "Nissan" }, catalogModel: { name: "X-Trail" }, manufacturingYear: 2025, description: "Long specification ".repeat(30) },
    location: { country: "Bahrain" }, pricing: { price: 1000 },
  };
  else if (url.pathname.includes("/vehicle-listings/sellers/")) data = { seller: {
    id: "012345678901234567890124", canonicalPath: dealerPath,
    name: "Hamad 89 Cars", businessCategory: "Car Dealers / Showrooms", isDealer: true,
    countryIso: "BH", city: "Manama", address: "Road 1", phone: "+97312345678",
  }, items: [], stats: {}, pagination: {} };
  else if (url.pathname.endsWith("/sitemap/urls")) data = { listings: sitemapListings, sellers: [] };
  else if (url.pathname.endsWith("/category-type-counts")) data = { counts: {} };
  else if (url.pathname.endsWith("/home-stats")) {
    const countryIso = url.searchParams.get("countryIso");
    const isBahrain = countryIso === "BH";
    data = {
      countryIso,
      activeListings: isBahrain ? 42 : 0,
      registeredUsers: isBahrain ? 15 : 2,
      dealersAndShowrooms: isBahrain ? 6 : 0,
      vehiclesSold: isBahrain ? 3 : 0,
      visitors: 5432,
      countryVisitors: isBahrain ? 1234 : 0,
      gccCountries: 6,
    };
  }
  else if (url.pathname.endsWith("/search")) data = {
    items: [{ id: "012345678901234567890123", title: `Crawler Fixture ${country}`,
      canonicalPath: "/listing/crawler-fixture-012345678901234567890123",
      brand: "Toyota", model: "Camry", year: 2024, price: 12000,
      country, location: country, sellerType: "owner", listingType: "SELL" }],
    pagination: { page: 1, limit: 24, totalItems: 1, totalPages: 1 },
  };
  else if (url.pathname.endsWith("/featured-dealers")) data = {
    items: [{
      id: "dealer-card", sellerId: "012345678901234567890124", name: "Hamad 89 Cars",
      location: "Sitra, Bahrain", canonicalPath: dealerPath,
      sellerPath: "/seller/hamad-89-cars-sitra-bahrain-012345678901234567890124",
    }],
    pagination: { page: 1, limit: 24, totalItems: 1, totalPages: 1 },
  };
  else if (url.pathname.endsWith("/advertisements")) data = {
    items: [], pagination: { page: 1, limit: 24, totalItems: 0, totalPages: 0 },
  };
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ success: true, data }));
});
await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
const port = Number(process.env.COUNTRY_QA_PORT || 3199);
const origin = `http://localhost:${port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--port", String(port)], {
  cwd: root, windowsHide: true, env: {
    ...process.env, NEXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${api.address().port}/api/v1`,
    NEXT_PUBLIC_SITE_URL: origin,
    NEXT_FONT_GOOGLE_MOCKED_RESPONSES: fontResponses,
  }, stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
child.stdout.on("data", (data) => { output += data; });
child.stderr.on("data", (data) => { output += data; });
const fetchPage = async (path, headers = {}) => {
  const response = await fetch(`${origin}${path}`, { headers: { "User-Agent": "Googlebot", ...headers }, signal: AbortSignal.timeout(240000) });
  const html = await response.text();
  return { response, html };
};
try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (output.includes("Ready in")) { ready = true; break; }
    if (child.exitCode !== null) throw new Error(output);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, `Next did not start: ${output}`);
  if (process.argv.includes("--home-stats-only")) {
    const { verifyLocationBrowser } = await import("./verifyLocationBrowser.mjs");
    await verifyLocationBrowser(origin, { homeStatsOnly: true });
  } else {
    await verifyCountryPages();
  }
} catch (error) {
  console.error(output.slice(-9000));
  throw error;
} finally {
  if (process.platform === "win32" && child.exitCode === null) {
    try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" }); } catch {}
  } else child.kill();
  api.closeAllConnections();
  await new Promise((resolve) => api.close(resolve));
  // Windows can briefly retain a directory handle after compiler shutdown.
  // Cleanup must not hide the original verification result.
  try {
    await unlink(fontResponses);
    for (let attempt = 0; attempt < 8; attempt++) {
      try { await rmdir(temporaryDirectory); break; }
      catch (error) {
        if (error.code !== "EBUSY" || attempt === 7) throw error;
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
  } catch (error) {
    console.warn(`Temporary QA cleanup: ${error.code}`);
  }
}

async function verifyCountryPages() {
  // node:http preserves the explicit Host header (fetch may replace it).
  const domainRedirect = await new Promise((resolve, reject) => {
    httpGet(`${origin}/sa/search/cars?lang=ar&q=Toyota`, {
      headers: { host: "gulfincart.com" },
    }, (response) => { response.resume(); resolve(response); }).on("error", reject);
  });
  assert.equal(domainRedirect.statusCode, 308);
  assert.equal(domainRedirect.headers.location, "https://www.gulfincart.com/sa/search/cars?lang=ar&q=Toyota");
  for (const path of ["/login", "/register", "/profile/wallet", "/payment/tap/return"]) {
    const privatePage = await fetchPage(path);
    assert.equal(privatePage.response.status, 200, path);
    assert.match(privatePage.html, /name="robots" content="noindex, follow"/, path);
  }
  for (const [code, name] of [["ae", "United Arab Emirates"], ["sa", "Saudi Arabia"], ["bh", "Bahrain"], ["kw", "Kuwait"], ["om", "Oman"], ["qa", "Qatar"]]) {
    const { response, html } = await fetchPage(`/${code}/search/cars`, {
      Cookie: "gic_language=ar", "x-gic-country": "xx", "x-gic-language": "ar",
    });
    assert.equal(response.status, 200, `${code}: ${html.slice(-500)}`);
    const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.match(markup, /<html[^>]+lang="en"/);
    assert.ok(markup.includes(`href="${origin}/${code}/search/cars"`), `${code}: canonical`);
    assert.match(markup, /href="\/listing\/crawler-fixture-012345678901234567890123"/);
    assert.match(markup, new RegExp(`<h1[^>]*>Cars in ${name}</h1>`));
    assert.match(markup, new RegExp(`<a[^>]+href="/${code}"[^>]*>Home</a>`));
    assert.ok(html.includes('"@type":"BreadcrumbList"'), `${code}: category breadcrumbs`);
    const arabic = await fetchPage(`/${code}/search/cars?lang=ar`);
    assert.match(arabic.html, /<h1[^>]*>السيارات في [^<]+<\/h1>/);
    assert.ok(arabic.html.includes(`href="/${code}?lang=ar"`));
    assert.ok(markup.includes(`href="/${code}/search/motorcycles"`), `${code}: country navigation`);
    assert.ok(markup.includes(`<title>${code.toUpperCase()} categoryCars title</title>`), `${code}: exact admin title`);
    assert.ok(markup.includes(`name="description" content="${code.toUpperCase()} categoryCars description"`), `${code}: exact admin description`);
    assert.ok(html.includes(`"@type":"Organization"`) && html.includes(`"name":"GulfInCart"`) && html.includes(`"description":"${code.toUpperCase()} footer description"`), `${code}: country sitewide schema`);
    assert.ok(requests.some((url) => url.pathname.endsWith("/search") && url.searchParams.get("country") === name));
  }
  const schemas = (html) => [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  for (const code of ["bh", "ae", "sa", "kw", "om", "qa"]) {
    const page = await fetchPage(`/${code}`);
    const hero = page.html.match(/<img[^>]*gic-home-hero-slide--active[^>]*>/)?.[0];
    assert.match(hero || "", /fetchPriority="high"/i);
    assert.match(hero || "", /home-hero-768\.webp 768w/);
    const json = schemas(page.html);
    assert.equal(json.filter((item) => item["@type"] === "WebSite").length, 1);
    assert.equal(json.filter((item) => item["@type"] === "Organization").length, 1);
    const website = json.find((item) => item["@type"] === "WebSite");
    assert.equal(website.name, "GulfInCart");
    assert.equal(website.url, `${origin}/${code}`);
    assert.ok(page.html.includes(`<title>${code.toUpperCase()} homepage title</title>`));
    assert.ok(page.html.includes(`name="description" content="${code.toUpperCase()} homepage description"`));
  }
  const banner = await fetch(`${origin}/images/home-ad-desktop-73cc9db76e9d.webp`);
  assert.equal(banner.status, 200);
  assert.equal(banner.headers.get("cache-control"), "public, max-age=31536000, immutable");
  await banner.arrayBuffer();
  for (const [path, expectedTitle, schemaType] of [
    ["/listing/crawler-fixture-012345678901234567890123", "Nissan X-Trail 2025 for Sale in Bahrain | GulfInCart", null],
    [dealerPath, "Hamad 89 Cars – Car Dealer in Bahrain | GulfInCart", "AutoDealer"],
  ]) {
    const page = await fetchPage(path);
    assert.equal(page.response.status, 200);
    assert.ok(page.html.includes(`<title>${expectedTitle}</title>`), expectedTitle);
    assert.ok(page.html.includes(`rel="canonical" href="${origin}${path}"`));
    assert.ok(!page.html.includes('content="Long specification'));
    if (schemaType) {
      const schema = schemas(page.html).find((item) => item["@type"] === schemaType);
      assert.ok(schema, "Dealer schema must exist in initial HTML");
      assert.equal(schema.url, `${origin}${path}`);
      assert.equal(schema.address.addressCountry, "BH");
    } else {
      assert.ok(requests.some(({ pathname }) => pathname.endsWith("/vehicle-listings/public/012345678901234567890123")));
      const json = schemas(page.html);
      const car = json.find((item) => Array.isArray(item["@type"]) && item["@type"].includes("Car"));
      assert.ok(car, "Car schema must exist in initial HTML");
      assert.ok(car["@type"].includes("Product"));
      assert.equal(car.url, `${origin}${path}`);
      assert.match(car.description, /^Long specification/);
      assert.ok(json.some((item) => item["@type"] === "Organization"));
      assert.equal(car.brand.name, "Nissan");
      assert.equal(car.model, "X-Trail");
      assert.equal(car.vehicleModelDate, "2025");
      assert.equal(car.offers.priceCurrency, "BHD");
      assert.equal(car.offers.price, 1000);
      assert.equal(car.itemCondition, "https://schema.org/UsedCondition");
      const breadcrumbs = json.find((item) => item["@type"] === "BreadcrumbList");
      assert.deepEqual(breadcrumbs.itemListElement.map(({ item }) => item), [
        `${origin}/bh`, `${origin}/bh/search/cars`, `${origin}${path}`,
      ]);
    }
  }
  const missingSeller = await fetchPage("/seller/missing-000000000000000000000001", {
    "User-Agent": "Mozilla/5.0",
  });
  assert.equal(missingSeller.response.status, 404);
  const arabicListing = await fetchPage("/listing/crawler-fixture-012345678901234567890123?lang=ar");
  assert.ok(arabicListing.html.includes("للبيع في البحرين"));
  const arabicDealer = await fetchPage(dealerPath, { Cookie: "gic_language=ar" });
  assert.ok(arabicDealer.html.includes("تاجر سيارات في البحرين"));
  const home = await fetchPage("/sa", { Cookie: "serviceLocation=%7B%22country%22%3A%7B%22name%22%3A%22Bahrain%22%2C%22iso2%22%3A%22BH%22%7D%7D; gic_language=ar" });
  assert.equal(home.response.status, 200);
  assert.match(home.html, /Crawler Fixture Saudi Arabia/);
  assert.match(home.html, /<title>SA homepage title<\/title>/);
  assert.ok(home.html.includes(`rel="canonical" href="${origin}/sa"`));
  for (const page of [home, await fetchPage("/bh/search/showroom-and-dealer")]) {
    assert.equal(page.response.status, 200);
    assert.ok(page.html.includes(`href="${dealerPath}"`));
    assert.doesNotMatch(page.html, /href="\/seller\/hamad-89-cars-sitra-bahrain-/);
  }
  for (const path of ["/", "/search/cars"]) {
    const fallback = await fetchPage(path, { Cookie: "serviceLocation=SA", "x-gic-country": "sa" });
    assert.equal(fallback.response.status, 200);
    assert.match(fallback.html, /Crawler Fixture Bahrain/);
    assert.ok(fallback.html.includes(`rel="canonical" href="${origin}/bh${path === "/" ? "" : path}"`));
    assert.ok(schemas(fallback.html).some((item) => item["@type"] === "Organization" && item.name === "GulfInCart" && item.description === "BH footer description"));
  }
  const arabic = await fetchPage("/sa/search/cars?lang=ar");
  assert.equal(arabic.response.status, 200);
  assert.match(arabic.html, /<html[^>]+lang="ar"/);
  assert.ok(arabic.html.includes(`rel="canonical" href="${origin}/sa/search/cars?lang=ar"`));
  const filtered = await fetchPage("/sa/search/cars?country=Bahrain&q=Toyota");
  assert.equal(filtered.response.status, 200);
  assert.match(filtered.html, /name="robots" content="noindex, follow"/);
  const invalid = await fetchPage("/xx/search/cars");
  assert.equal(invalid.response.status, 404);
  // Next's notFound() can stream a 200 after headers flush, but must always
  // emit noindex so the missing category cannot enter search results.
  const invalidCategory = await fetchPage("/ae/search/not-a-category");
  assert.ok([200, 404].includes(invalidCategory.response.status));
  assert.match(invalidCategory.html, /name="robots" content="noindex(?:, follow)?"/);
  const sitemap = await fetchPage("/sitemap.xml");
  assert.equal(sitemap.response.status, 200);
  assert.doesNotMatch(sitemap.html, /xmlns:xhtml=/);
  assert.doesNotMatch(sitemap.html, /<sitemapindex/);
  if (sitemapListings.length) {
    assert.equal((sitemap.html.match(/<url>/g) || []).length, 49000);
    const second = await fetchPage("/sitemap2.xml");
    assert.equal(second.response.status, 200);
    assert.equal((second.html.match(/<url>/g) || []).length, 49000);
    const third = await fetchPage("/sitemap3.xml");
    assert.equal(third.response.status, 200);
    assert.equal((third.html.match(/<url>/g) || []).length, 141);
    assert.equal((await fetchPage("/sitemap4.xml")).response.status, 404);
  } else {
    assert.equal((await fetchPage("/sitemap2.xml")).response.status, 404);
  }
  assert.equal((await fetchPage("/sitemap/0.xml")).response.status, 404);
  const robots = await fetchPage("/robots.txt");
  assert.equal(robots.response.status, 200);
  assert.ok(robots.html.includes(`Sitemap: ${origin}/sitemap.xml`));
  assert.equal(robots.html.includes(`Sitemap: ${origin}/sitemap2.xml`), Boolean(sitemapListings.length));
  assert.equal(robots.html.includes(`Sitemap: ${origin}/sitemap3.xml`), Boolean(sitemapListings.length));
  assert.ok(sitemap.html.includes(`${origin}/sa/search/cars?lang=ar`));
  assert.doesNotMatch(sitemap.html, /<\?xml-stylesheet/);
  if (process.env.LOCATION_QA_BROWSER === "1") {
    const { verifyLocationBrowser } = await import("./verifyLocationBrowser.mjs");
    await verifyLocationBrowser(origin);
  }
  console.log("PASS: six country pages render listing links in initial HTML; cookie/header conflicts, country homepage, Arabic, filtered pages, 404s and sitemap verified.");
}
