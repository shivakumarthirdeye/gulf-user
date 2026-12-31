import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { translateStaticText, staticTextTranslations } from "../src/i18n/staticTranslations.js";
import { publicArabicTranslations } from "../src/i18n/publicTranslations.js";
import { termsArabicSections, privacyArabicSections } from "../src/i18n/legalTranslations.js";
import { termsAndConditionsContent, privacyPolicyContent } from "../src/modules/legal/legalContent.js";
import { formatDaysAgo } from "../src/i18n/formatters.js";

const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const uiAssets = await readFile(new URL("../src/utils/uiAssets.js", import.meta.url), "utf8");
const serviceSource = await readFile(new URL("../src/constants/serviceLocations.js", import.meta.url), "utf8");
const { formatServicePrice, getServicePriceParts } = await import(moduleUrl(
  serviceSource.replace("@/utils/uiAssets", moduleUrl(uiAssets)),
));

test("every public Arabic message has an Arabic translation and preserves its English source", () => {
  for (const [source, arabic] of Object.entries(publicArabicTranslations)) {
    assert.match(arabic, /[\u0600-\u06ff]/u, source);
    assert.equal(translateStaticText("en", source), source);
    assert.equal(translateStaticText("ar", source), arabic, source);
  }
});

for (const [name, document, sections] of [
  ["terms", termsAndConditionsContent, termsArabicSections],
  ["privacy", privacyPolicyContent, privacyArabicSections],
]) {
  test(`${name}: every section and paragraph has an Arabic counterpart, without dropping legal content`, () => {
    assert.equal(sections.length, document.sections.length);
    assert.match(translateStaticText("ar", document.title), /[\u0600-\u06ff]/u);
    document.sections.forEach((section, index) => {
      assert.equal(sections[index].length, section.content.length + 1, section.title);
      for (const source of [section.title, ...section.content.map((block) => block.text)]) {
        const arabic = translateStaticText("ar", source);
        assert.equal(arabic, staticTextTranslations.ar[source], source);
        if (source !== "GulfInCart") assert.match(arabic, /[\u0600-\u06ff]/u, source);
        assert.equal(translateStaticText("en", source), source);
      }
    });
  });
}

test("rental prices use selected-language units for each supported interval and currency", () => {
  for (const currency of ["BHD", "SAR", "AED", "KWD", "OMR", "QAR"]) {
    const options = { currency, listingType: "RENT", rentalPrices: { daily: 10, weekly: 60, monthly: 200 } };
    assert.equal(formatServicePrice(10, { ...options, language: "ar" }), `${currency} 10 / يوم, ${currency} 60 / أسبوع, ${currency} 200 / شهر`);
    assert.equal(formatServicePrice(10, { ...options, language: "en" }), `${currency} 10 / day, ${currency} 60 / week, ${currency} 200 / month`);
    const parts = getServicePriceParts(10, { ...options, language: "ar" });
    assert.equal(parts.primary, `${currency} 10 / يوم`);
    assert.deepEqual(parts.secondary, [`${currency} 60 / أسبوع`, `${currency} 200 / شهر`]);
    assert.equal(formatServicePrice(10, { currency, listingType: "RENT", language: "ar" }), `${currency} 10 / يوم`);
  }
});

test("composed text fallback handles rental units and accessible actions without rewriting free text", () => {
  assert.equal(translateStaticText("ar", "BHD 100/day"), "BHD 100/ يوم");
  assert.equal(translateStaticText("ar", "BHD 10 / day, BHD 60 / week"), "BHD 10 / يوم, BHD 60 / أسبوع");
  assert.equal(translateStaticText("ar", "3/3 added"), "تمت إضافة 3 من 3");
  assert.equal(translateStaticText("ar", "Remove Toyota Land Cruiser"), "إزالة Toyota Land Cruiser");
  assert.equal(translateStaticText("ar", "Download Terms & Conditions"), "تنزيل الشروط والأحكام");
  for (const text of ["Toyota Land Cruiser", "support@gulfincart.com", "https://example.com/day", "Available any day", "INV-2026-10"]) {
    assert.equal(translateStaticText("ar", text), text);
  }
});

test("Arabic relative dates distinguish singular, dual, few and many", () => {
  for (const [count, expected] of [[0, "اليوم"], [1, "منذ يوم واحد"], [2, "منذ يومين"], [3, "منذ 3 أيام"], [11, "منذ 11 يومًا"], [100, "منذ 100 يوم"]]) {
    assert.equal(formatDaysAgo(count, "ar"), expected);
  }
  assert.equal(formatDaysAgo(1, "en"), "1 Day ago");
  assert.equal(formatDaysAgo(3, "en"), "3 Days ago");
});
