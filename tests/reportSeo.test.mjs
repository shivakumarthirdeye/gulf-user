import assert from "node:assert/strict";
import test from "node:test";
import { listingMetadata, listingSchema, sellerMetadata, sellerSchema, organizationSchema, websiteSchema, serializeSchema } from "../src/modules/seo/metadata.js";

const countries = ["Bahrain", "United Arab Emirates", "Saudi Arabia", "Kuwait", "Oman", "Qatar"];
const listing = { listingType: "SELL", vehicleInfo: { brand: { name: "Nissan" }, catalogModel: { name: "X-Trail" }, manufacturingYear: 2025, description: "Wrong long specifications ".repeat(30) }, location: { country: "Bahrain" } };

test("vehicle sale markup includes Google Product typing and listing data", () => {
  const url = "https://www.gulfincart.com/listing/x-trail";
  const image = "https://images.example.com/x-trail.jpg";
  const schema = listingSchema({
    ...listing,
    listingType: "SALE",
    condition: "USED",
    vehicleInfo: { ...listing.vehicleInfo, transmission: "Automatic", description: "Call +973 3600 1234 or seller@example.com" },
    pricing: { price: 7500 },
    media: { featuredImage: { url: image }, images: [{ url: image }] },
  }, { url, name: "Nissan X-Trail", category: "CAR", currency: "BHD" });

  assert.deepEqual(schema["@type"], ["Car", "Product"]);
  assert.equal(schema.name, "Nissan X-Trail");
  assert.equal(schema.description, "2025 Nissan X-Trail. Automatic");
  assert.doesNotMatch(serializeSchema(schema), /3600|seller@example\.com/);
  assert.equal(schema.brand.name, "Nissan");
  assert.equal(schema.model, "X-Trail");
  assert.equal(schema.vehicleModelDate, "2025");
  assert.equal(schema.itemCondition, "https://schema.org/UsedCondition");
  assert.deepEqual(schema.image, [image]);
  assert.equal(schema.url, url);
  assert.deepEqual(schema.offers, {
    "@type": "Offer",
    url,
    price: 7500,
    priceCurrency: "BHD",
    availability: "https://schema.org/InStock",
  });
});

test("vehicle rentals use period rates and a lease offer", () => {
  const schema = listingSchema({
    ...listing,
    listingType: "RENT",
    pricing: { price: 8000, currency: "BHD", rentalPrices: { daily: 15, weekly: 90, monthly: 300 } },
    isSold: true,
  }, { url: "https://www.gulfincart.com/listing/x-trail", name: "Nissan X-Trail", category: "CAR" });

  assert.equal(schema["@type"], "Car");
  assert.equal(schema.offers["@type"], "OfferForLease");
  assert.equal(schema.offers.businessFunction, "http://purl.org/goodrelations/v1#LeaseOut");
  assert.equal(schema.offers.price, undefined);
  assert.equal(schema.offers.availability, "https://schema.org/OutOfStock");
  assert.deepEqual(schema.offers.priceSpecification, [[15, "DAY"], [90, "WEE"], [300, "MON"]]
    .map(([price, unitCode]) => ({ "@type": "UnitPriceSpecification", price, priceCurrency: "BHD", unitCode })));

  const legacy = listingSchema({ listingType: "RENT", pricing: { price: 20 } },
    { name: "Legacy rental", currency: "BHD", category: "CAR" });
  assert.equal(legacy.offers.price, undefined);
  assert.deepEqual(legacy.offers.priceSpecification, [
    { "@type": "UnitPriceSpecification", price: 20, priceCurrency: "BHD", unitCode: "DAY" },
  ]);
});
test("listing metadata includes real identity, purpose and country for every GCC country and category", () => {
  for (const country of countries) for (const category of ["CAR", "MOTORBIKE", "COMMERCIAL", "HEAVY_EQUIPMENT", "BUGGY", "CARAVAN"]) for (const listingType of ["SELL", "RENT"]) {
    const metadata = listingMetadata({ ...listing, listingType, category: { vehicleFormType: category }, location: { country } });
    assert.equal(metadata.title, `Nissan X-Trail 2025 for ${listingType === "RENT" ? "Rent" : "Sale"} in ${country} | GulfInCart`);
    assert.ok(metadata.description.length >= 140 && metadata.description.length <= 160, metadata.description);
    assert.ok(metadata.description.endsWith("."));
    assert.ok(!metadata.description.includes("Wrong long"));
  }
});
test("missing fields, special numbers and long names keep complete descriptions", () => {
  assert.equal(listingMetadata(null).title, "");
  const metadata = listingMetadata({ vehicleInfo: { title: "Excavator", manufacturingYear: 2025 } });
  assert.match(metadata.title, /^Excavator for Sale/);
  assert.doesNotMatch(metadata.title, /undefined|null/);
  assert.match(listingMetadata({ vehicleInfo: { plateNumber: "1234" } }).title, /^Plate Number 1234/);
  const long = listingMetadata({ ...listing, vehicleInfo: { title: "Very long vehicle name ".repeat(15) } });
  assert.ok(long.description.endsWith(" on GulfInCart."));
});
test("dealer metadata uses business category and correct schema without an admin setting", () => {
  for (const countryIso of ["BH", "AE", "SA", "KW", "OM", "QA"]) {
    const seller = { name: "Hamad 89 Cars", businessCategory: "Car Dealers / Showrooms", isDealer: true, countryIso, city: "Manama", address: "Road 1", phone: "+97312345678" };
    const metadata = sellerMetadata(seller);
    assert.match(metadata.title, /Hamad 89 Cars – Car Dealer in/);
    assert.ok(metadata.description.length <= 160);
    const schema = sellerSchema(seller, "https://gulfincart.com", "/seller/existing-slug");
    assert.equal(schema["@type"], "AutoDealer");
    assert.equal(schema.url, "https://www.gulfincart.com/seller/existing-slug");
    assert.equal(schema.address["@type"], "PostalAddress");
    assert.equal(schema.telephone, seller.phone);
  }
  for (const [businessCategory, expected] of [["Heavy Equipment Rental Companies", "LocalBusiness"], ["Vehicle Rental Companies", "AutoRental"], ["Motorcycle Dealers", "MotorcycleDealer"], ["Unrecognized category", "LocalBusiness"]]) {
    assert.equal(sellerMetadata({ businessCategory, isDealer: true }) .schemaType, expected);
  }
  assert.equal(sellerMetadata({ name: "Private owner" }).schemaType, "Person");
  assert.equal(sellerSchema(null, "https://www.gulfincart.com", "/seller/missing"), null);
});
test("Arabic metadata localizes purpose, countries and business type", () => {
  assert.match(listingMetadata({ ...listing, listingType: "RENT" }, "ar").title, /للإيجار في البحرين/);
  const dealer = sellerMetadata({ name: "Hamad", businessCategory: "Car Dealers / Showrooms", countryIso: "BH" }, "ar");
  assert.match(dealer.title, /تاجر سيارات في البحرين/);
  assert.equal(dealer.schemaType, "AutoDealer");
  assert.match(dealer.description, /البحرين/);
});
test("homepage and organization schemas link consistently and escape script content", () => {
  const organization = organizationSchema("https://gulfincart.com", "Actual country description");
  assert.equal(organization.name, "GulfInCart");
  assert.equal(organization["@type"], "Organization");
  for (const code of ["bh", "ae", "sa", "kw", "om", "qa"]) for (const language of ["en", "ar"]) {
    const schema = websiteSchema("https://gulfincart.com", code, language, "Existing homepage description");
    assert.equal(schema.name, "GulfInCart");
    assert.equal(schema["@type"], "WebSite");
    assert.equal(schema.url, `https://www.gulfincart.com/${code}${language === "ar" ? "?lang=ar" : ""}`);
    assert.equal(schema.publisher["@id"], organization["@id"]);
  }
  const serialized = serializeSchema({ name: "</script><script>alert(1)</script>" });
  assert.ok(!serialized.includes("<"));
  assert.equal(JSON.parse(serialized).name, "</script><script>alert(1)</script>");
});
