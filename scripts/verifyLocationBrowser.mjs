// Optional browser checks invoked by verifyCountryPages.mjs with LOCATION_QA_BROWSER=1.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

export async function verifyLocationBrowser(origin, { homeStatsOnly = false } = {}) {
  const require = createRequire(new URL("../../gulf-server/package.json", import.meta.url));
  const { default: puppeteer } = await import(pathToFileURL(require.resolve("puppeteer-core")).href);
  const browser = await puppeteer.launch({
    executablePath: process.env.LOCATION_QA_BROWSER_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  const contexts = [];
  const newPage = async (payload, stored) => {
    const context = await browser.createBrowserContext();
    contexts.push(context);
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.setViewport({ width: 1280, height: 900 });
    if (stored) await page.evaluateOnNewDocument((value) => localStorage.setItem("serviceLocation", JSON.stringify(value)), stored);
    await page.setRequestInterception(true);
    let lookups = 0;
    page.on("request", (request) => {
      if (request.url().startsWith("https://ipapi.co/json/")) {
        lookups++;
        if (payload === "error") return void request.abort();
        return void request.respond({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(payload) });
      }
      void request.continue();
    });
    return { page, lookups: () => lookups };
  };
  try {
    const direct = await newPage({ country_code: "SA", city: "Riyadh" }, { country: { iso2: "SA", name: "Saudi Arabia" }, city: { name: "Riyadh" } });
    await direct.page.goto(`${origin}/bh`);
    await direct.page.waitForFunction(() => JSON.parse(localStorage.getItem("serviceLocation"))?.country.iso2 === "BH");
    assert.equal(new URL(direct.page.url()).pathname, "/bh");
    assert.equal(direct.lookups(), 0);
    assert.equal(await direct.page.$('[role="dialog"]'), null);
    assert.ok((await direct.page.content()).includes("Crawler Fixture Bahrain"));

    const verifyHomeStats = async (page, expectedCounters, expectedLabels) => {
      const section = await page.waitForFunction(() => [...document.querySelectorAll("h2")]
        .find((heading) => heading.textContent.trim() === "The numbers behind the platform")
        ?.closest("section"));
      await section.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await page.waitForFunction((element, counters) => {
        const actual = [...element.querySelectorAll(".tabular-nums")].map((span) => span.textContent.trim());
        return JSON.stringify(actual) === JSON.stringify(counters);
      }, {}, section, expectedCounters);
      const statsText = await section.evaluate((element) => element.textContent);
      for (const label of expectedLabels) assert.ok(statsText.includes(label), label);
      assert.doesNotMatch(statsText, /Total Visitors|Since country tracking began/);
    };
    const statLabels = ["Active Listings", "Registered users", "Dealer & Showrooms", "Vehicles marked as sold", "GCC Countries"];
    await verifyHomeStats(direct.page, ["42+", "15+", "6+", "3+", "1,234", "6"], [...statLabels, "Visitors in Bahrain"]);
    await direct.page.goto(`${origin}/sa`);
    await verifyHomeStats(direct.page, ["0", "2+", "0", "0", "0", "6"], [...statLabels, "Visitors in Saudi Arabia"]);
    console.log("PASS: Bahrain and Saudi home stats show the API counters, labels and country visitor counts.");
    if (homeStatsOnly) return;

    const saudi = await newPage({ country_code: "SA", city: "Riyadh" });
    await saudi.page.goto(`${origin}/?lang=ar`);
    await saudi.page.waitForFunction(() => location.pathname === "/sa" && location.search === "?lang=ar");
    assert.equal(await saudi.page.evaluate(() => JSON.parse(localStorage.getItem("serviceLocation")).city.name), "Riyadh");

    for (const payload of [{ country_code: "IN", city: "Mumbai" }, "error"]) {
      const outside = await newPage(payload);
      await outside.page.goto(`${origin}/`);
      await outside.page.waitForSelector('[role="dialog"]');
      assert.equal(new URL(outside.page.url()).pathname, "/");
      assert.equal(await outside.page.evaluate(() => localStorage.getItem("serviceLocation")), null);
      assert.ok((await outside.page.content()).includes("Crawler Fixture Bahrain"));
      if (payload !== "error") {
        // The existing modal's city choice still switches country and closes.
        await outside.page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((button) => button.textContent.trim() === "Riyadh").click());
        await outside.page.waitForFunction(() => location.pathname === "/sa");
        await outside.page.waitForSelector('[role="dialog"]', { hidden: true });
      }
    }

    const returning = await newPage({ country_code: "IN" }, { country: { iso2: "SA", name: "Saudi Arabia" }, city: { name: "Riyadh" } });
    await returning.page.goto(`${origin}/`);
    await returning.page.waitForFunction(() => location.pathname === "/sa");
    assert.equal(returning.lookups(), 0);

    const { page } = await newPage({ country_code: "IN" });
    await page.goto(`${origin}/sitemap.xml`);
    await page.waitForFunction(() => getComputedStyle(document.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9", "url")[0]).display === "grid");
    assert.equal(await page.evaluate(() => document.getElementsByTagName("parsererror").length), 0);
    if (process.env.LOCATION_QA_SCREENSHOT) await page.screenshot({ path: process.env.LOCATION_QA_SCREENSHOT });
    await page.setViewport({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (process.env.LOCATION_QA_MOBILE_SCREENSHOT) await page.screenshot({ path: process.env.LOCATION_QA_MOBILE_SCREENSHOT });
    console.log("PASS: browser auto-detection, explicit-country priority, outside-Gulf/error modal, saved preference, manual selection and desktop/mobile sitemap styling.");
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    await browser.close();
  }
}
