import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const envUrl = moduleUrl('export const API_BASE_URL = "https://api.example.test"; export const SITE_URL = "https://example.test";');
const routingUrl = moduleUrl(await readFile(new URL("../src/utils/countryRouting.js", import.meta.url), "utf8"));
const connectionUrl = moduleUrl("export const connection = async () => {};");
const sitemapUrl = moduleUrl((await readFile(new URL("../src/services/sitemap.server.js", import.meta.url), "utf8"))
  .replace("@/config/env", envUrl).replace("@/utils/countryRouting", routingUrl));
const { default: sitemap, getSitemapUrls } = await import(sitemapUrl);
const { GET } = await import(moduleUrl((await readFile(new URL("../src/app/sitemap.xml/route.js", import.meta.url), "utf8"))
  .replace("@/config/env", envUrl).replace("next/server", connectionUrl).replace("@/services/sitemap.server", sitemapUrl)));
const { default: robots } = await import(moduleUrl((await readFile(new URL("../src/app/robots.js", import.meta.url), "utf8"))
  .replace("next/server", connectionUrl).replace("@/services/sitemap.server", sitemapUrl)));
const { GET: chunkGET } = await import(moduleUrl((await readFile(new URL("../src/app/sitemap/[id]/route.js", import.meta.url), "utf8"))
  .replace("next/server", connectionUrl).replace("@/services/sitemap.server", sitemapUrl)));

test("regular sitemap files include every public URL beyond the old limits, without duplicates", async (t) => {
  const listings = Array.from({ length: 45001 }, (_, id) => ({
    path: `/listing/vehicle-${id}`, lastModified: "2026-10-19T00:00:00.000Z", priority: 0.8,
  }));
  const sellers = Array.from({ length: 5001 }, (_, id) => ({ path: `/seller/dealer-${id}` }));
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: {
    listings: [...listings, listings[0]], sellers,
  } }));

  assert.deepEqual(await getSitemapUrls(), ["https://example.test/sitemap.xml", "https://example.test/sitemap2.xml"]);
  assert.deepEqual((await robots()).sitemap, await getSitemapUrls());
  const first = await sitemap({ id: Promise.resolve("0") });
  const second = await sitemap({ id: Promise.resolve("1") });
  assert.equal(first.length, 49000);
  const entries = [...first, ...second];
  assert.equal(entries.length, 8 + 132 + listings.length + sellers.length);
  const urls = new Set(entries.map(({ url }) => url));
  for (const code of ["ae", "sa", "bh", "kw", "om", "qa"]) {
    assert.ok(urls.has(`https://example.test/${code}`));
    assert.ok(urls.has(`https://example.test/${code}/search/cars`));
    assert.ok(urls.has(`https://example.test/${code}/search/cars?lang=ar`));
    const entry = entries.find(({ url }) => url === `https://example.test/${code}/search/cars`);
    assert.equal(entry.alternates.languages[`en-${code.toUpperCase()}`], entry.url);
    assert.equal(entry.alternates.languages[`ar-${code.toUpperCase()}`], `${entry.url}?lang=ar`);
  }
  assert.equal(urls.size, entries.length);
  for (const slug of ["cars", "motorcycles", "commercial-vehicles", "heavy-equipment", "buggies", "caravans", "special-number", "showroom-and-dealer", "advertisement"]) {
    assert.ok(urls.has(`https://example.test/bh/search/${slug}`), slug);
    assert.ok(!urls.has(`https://example.test/search/${slug}`), "Bahrain aliases use canonical country URLs");
  }
  assert.ok(urls.has("https://example.test/listing/vehicle-45000"));
  assert.ok(urls.has("https://example.test/seller/dealer-5000"));
  assert.equal(entries.find(({ url }) => url.endsWith("/listing/vehicle-0")).lastModified.toISOString(), "2026-10-19T00:00:00.000Z");
  assert.equal(entries.find(({ url }) => url.endsWith("/bh")).lastModified, undefined);
  const rules = (await robots()).rules[0];
  assert.equal(rules.allow, "/");
  assert.equal(rules.disallow, undefined, "crawlers must be able to read private page noindex");
  for (const path of ["login", "register", "profile", "payment", "saved"]) {
    assert.ok(!urls.has(`https://example.test/${path}`));
  }

  const response = await GET();
  assert.match(response.headers.get("Content-Type"), /application\/xml/);
  const xml = await response.text();
  assert.match(xml, /<urlset /);
  assert.doesNotMatch(xml, /<sitemapindex/);
  assert.doesNotMatch(xml, /<\?xml-stylesheet/);
  assert.match(xml, /\n  <url>\n    <loc>/);
  assert.equal((xml.match(/<url>/g) || []).length, 49000);
  const overflow = await chunkGET(null, { params: Promise.resolve({ id: "sitemap2.xml" }) });
  assert.equal(overflow.status, 200);
  assert.equal(((await overflow.text()).match(/<url>/g) || []).length, entries.length - 49000);

});

test("sitemap uses standard XML for Chrome's tree viewer, escapes URLs, and rejects invalid chunks", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: {
    listings: [{ path: "/listing/car?x=1&y=2" }], sellers: [],
  } }));
  const response = await GET();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Type"), /application\/xml/);
  const body = await response.text();
  assert.match(body, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.doesNotMatch(body, /xhtml|<\?xml-stylesheet/);
  assert.match(body, /<loc>https:\/\/example.test\/listing\/car\?x=1&amp;y=2<\/loc>/);
  assert.match(body, /<loc>https:\/\/example.test\/sa\/search\/cars\?lang=ar<\/loc>/);
  assert.equal((body.match(/<url>/g) || []).length, 141);
  for (const id of ["bad.xml", "-1.xml", "0", "0.xml", "sitemap1.xml", "sitemap02.xml", "sitemap0.xml", "sitemap2.xml", "sitemap99999999999999999999.xml"]) {
    assert.equal((await chunkGET(null, { params: Promise.resolve({ id }) })).status, 404);
  }
});

test("API failures and malformed payloads fail instead of serving a partial sitemap", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  await assert.rejects(getSitemapUrls(), /Sitemap API failed: 503/);
  await assert.rejects(GET(), /Sitemap API failed: 503/);
  await assert.rejects(sitemap({ id: Promise.resolve("0") }), /Sitemap API failed: 503/);
  fetchMock.mock.mockImplementation(async () => Response.json({ data: {} }));
  await assert.rejects(getSitemapUrls(), /Invalid sitemap API response/);
  fetchMock.mock.mockImplementation(async () => { throw new Error("Network unavailable"); });
  await assert.rejects(getSitemapUrls(), /Network unavailable/);
});


test("49,000 URL boundaries produce only needed files, including third-file overflow", async (t) => {
  let listings = [];
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: { listings, sellers: [] } }));
  const staticCount = (await sitemap({ id: 0 })).length;
  assert.deepEqual(await getSitemapUrls(), ["https://example.test/sitemap.xml"]);
  for (const total of [48999, 49000, 49001, 98000, 98001]) {
    listings = Array.from({ length: total - staticCount }, (_, id) => ({ path: `/listing/fixture-${id}` }));
    listings.push(listings[0]); // Deduplicate before counting/splitting.
    const count = Math.ceil(total / 49000);
    const expectedFiles = Array.from({ length: count }, (_, id) => `https://example.test/sitemap${id ? id + 1 : ""}.xml`);
    assert.deepEqual(await getSitemapUrls(), expectedFiles);
    assert.deepEqual((await robots()).sitemap, expectedFiles);
    const urls = [];
    for (let id = 0; id < count; id++) {
      const entries = await sitemap({ id });
      assert.equal(entries.length, Math.min(49000, total - id * 49000));
      urls.push(...entries.map((entry) => entry.url));
    }
    assert.equal(urls.length, total);
    assert.equal(new Set(urls).size, total);
    assert.equal((await chunkGET(null, { params: Promise.resolve({ id: `sitemap${count + 1}.xml` }) })).status, 404);
    if (count === 3) {
      const third = await chunkGET(null, { params: Promise.resolve({ id: "sitemap3.xml" }) });
      assert.equal(third.status, 200);
      assert.equal(((await third.text()).match(/<url>/g) || []).length, 1);
    }
  }
});
