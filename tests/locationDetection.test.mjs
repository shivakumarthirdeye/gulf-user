import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const assetUrl = moduleUrl('export const getUiAssetUrl = (path) => path;');
const countriesUrl = moduleUrl((await readFile(new URL("../src/constants/serviceLocations.js", import.meta.url), "utf8"))
  .replace("@/utils/uiAssets", assetUrl));
const axiosUrl = moduleUrl('export default { get: (...args) => globalThis.locationTestGet(...args) };');
const { detectServiceLocation } = await import(moduleUrl((await readFile(new URL("../src/utils/detectServiceCountry.js", import.meta.url), "utf8"))
  .replace('"axios"', JSON.stringify(axiosUrl)).replace("@/constants/serviceLocations", countriesUrl)));

test("IP detection selects supported city/region, defaults unknown cities, and rejects non-Gulf locations", async () => {
  for (const [payload, iso, city] of [
    [{ country_code: "SA", city: "Riyadh" }, "SA", "Riyadh"],
    [{ country_code: "sa", city: "Jeddah", region: "Makkah" }, "SA", "Makkah"],
    [{ country_code: "AE", city: " dubai " }, "AE", "Dubai"],
    [{ country_code: "BH", city: "Manama", region: "Capital Governorate" }, "BH", "Capital Governorate"],
    [{ country_code: "QA", city: "Unknown" }, "QA", "Doha"],
    [{ country_code: "KW" }, "KW", "Al Asimah"],
    [{ countryCode: "OM", city: "Muscat" }, "OM", "Muscat"],
    [{ country_code: "IN", city: "Mumbai" }, null, null],
    [{ error: true, country_code: "SA" }, null, null],
    [{}, null, null],
  ]) {
    globalThis.locationTestGet = async (url, options) => {
      assert.equal(url, "https://ipapi.co/json/");
      assert.equal(options.timeout, 5000);
      return { data: payload };
    };
    const result = await detectServiceLocation();
    assert.equal(result?.country.iso2 || null, iso);
    assert.equal(result?.city.name || null, city);
  }
  globalThis.locationTestGet = async () => { throw new Error("IP lookup unavailable"); };
  await assert.rejects(detectServiceLocation(), /IP lookup unavailable/);
  delete globalThis.locationTestGet;
});
