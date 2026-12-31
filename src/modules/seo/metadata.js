// Pure builders shared by server metadata and JSON-LD. Never use visitor location.
const countries = [
  ["AE", "United Arab Emirates", "الإمارات العربية المتحدة"],
  ["SA", "Saudi Arabia", "المملكة العربية السعودية"],
  ["BH", "Bahrain", "البحرين"], ["KW", "Kuwait", "الكويت"],
  ["OM", "Oman", "عمان"], ["QA", "Qatar", "قطر"],
];
const text = (value) => typeof value === "string" || typeof value === "number"
  ? String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
const join = (...values) => values.map(text).filter(Boolean).join(" ");
function findCountry(value) {
  const token = text(value);
  const alias = { UAE: "AE", KSA: "SA" }[token.toUpperCase()] || token;
  return countries.find((row) => row.some((part) => part.toLowerCase() === alias.toLowerCase()));
}
export function countryName(value, language = "en") {
  return findCountry(value)?.[language === "ar" ? 2 : 1] || text(value);
}
export function countryIso(value) {
  return findCountry(value)?.[0];
}

// Choose complete, progressively shorter sentences, rather than slicing user copy.
function descriptionFor(subject, location, purpose, language, dealer = false) {
  const ar = language === "ar";
  const place = location ? `${ar ? " في " : " in "}${location}` : "";
  const core = ar
    ? `${dealer ? "تعرّف على" : "استكشف"} ${subject}${purpose ? ` ${purpose}` : ""}${place} على GulfInCart.`
    : `${dealer ? "Discover" : "Explore"} ${subject}${purpose ? ` ${purpose}` : ""}${place} on GulfInCart.`;
  const endings = ar
    ? dealer ? [" تصفح الإعلانات المتاحة وتفاصيل النشاط التجاري ومعلومات الاتصال، وتواصل مع البائع مباشرة.", " تصفح الإعلانات ومعلومات النشاط التجاري وتواصل مع البائع مباشرة.", " تصفح الإعلانات ومعلومات الاتصال."]
      : [" شاهد الصور والمواصفات وتفاصيل البائع، وتواصل معه مباشرة للحصول على مزيد من المعلومات.", " شاهد الصور والمواصفات وتفاصيل البائع وتواصل معه مباشرة.", " شاهد الصور وتواصل مع البائع."]
    : dealer ? [" Browse available listings, business information and contact details, and connect with the seller directly.", " View available listings and business details, and contact the seller directly.", " Browse listings and contact details."]
      : [" View photos, specifications and seller details, and contact the seller directly.", " View photos and specifications, and contact the seller directly.", " View photos and contact the seller."];
  const options = [...endings.map((ending) => core + ending), core];
  return options.find((value) => value.length >= 140 && value.length <= 160)
    || options.find((value) => value.length <= 160) || core;
}

export function listingMetadata(listing, language = "en") {
  if (!listing) return { title: "", description: "", name: "" };
  const info = listing.vehicleInfo || {};
  const identity = join(info.brand?.name || info.brandOther, info.catalogModel?.name || info.catalogModelOther);
  const name = info.plateNumber ? join(language === "ar" ? "رقم لوحة" : "Plate Number", info.plateNumber)
    : identity ? join(identity, info.manufacturingYear)
      : text(info.title) || join(listing.category?.name || (language === "ar" ? "مركبة أو معدات" : "Vehicle or equipment"), info.manufacturingYear);
  const purpose = language === "ar"
    ? listing.listingType === "RENT" ? "للإيجار" : "للبيع"
    : listing.listingType === "RENT" ? "for rent" : "for sale";
  const country = countryName(listing.location?.country, language);
  const location = [text(listing.location?.city), country].filter(Boolean).join(", ");
  const titlePurpose = language === "ar" ? purpose : listing.listingType === "RENT" ? "for Rent" : "for Sale";
  return {
    name,
    title: `${join(name, titlePurpose)}${country ? `${language === "ar" ? " في " : " in "}${country}` : ""} | GulfInCart`,
    description: descriptionFor(name, location, purpose, language),
  };
}

const businessTypes = {
  "Car Dealers / Showrooms": ["Car Dealer", "تاجر سيارات", "AutoDealer"],
  "Motorcycle Dealers": ["Motorcycle Dealer", "تاجر دراجات نارية", "MotorcycleDealer"],
  "Commercial Vehicle Dealers": ["Commercial Vehicle Dealer", "تاجر مركبات تجارية", "AutoDealer"],
  "Heavy Equipment Dealers": ["Heavy Equipment Dealer", "تاجر معدات ثقيلة", "LocalBusiness"],
  "Buggy / ATV Dealers": ["Buggy / ATV Dealer", "تاجر مركبات باغي ودراجات رباعية", "LocalBusiness"],
  "Caravan / Motorhome Dealers": ["Caravan / Motorhome Dealer", "تاجر كرفانات ومنازل متنقلة", "AutoDealer"],
  "Vehicle Rental Companies": ["Vehicle Rental", "تأجير مركبات", "AutoRental"],
  "Heavy Equipment Rental Companies": ["Heavy Equipment Rental", "تأجير معدات ثقيلة", "LocalBusiness"],
  "Spare Parts & Accessories": ["Spare Parts & Accessories", "قطع غيار وإكسسوارات", "AutoPartsStore"],
  "Tyre Shops": ["Tyre Shop", "متجر إطارات", "TireShop"],
  "Battery Shops": ["Battery Shop", "متجر بطاريات", "AutoPartsStore"],
  "Garages / Auto Repair": ["Auto Repair", "إصلاح سيارات", "AutoRepair"],
  "Vehicle Service Centres": ["Vehicle Service Centre", "مركز خدمة مركبات", "AutoRepair"],
  "Car Wash & Detailing": ["Car Wash & Detailing", "غسيل وتنظيف سيارات", "AutoWash"],
  "Car Care / Polishing / Ceramic Coating": ["Car Care / Polishing / Ceramic Coating", "عناية وتلميع وطلاء سيراميك للسيارات", "AutomotiveBusiness"],
  "Auto Electrical Services": ["Auto Electrical Services", "خدمات كهرباء السيارات", "AutoRepair"],
  "Vehicle AC Services": ["Vehicle AC Services", "خدمات تكييف المركبات", "AutoRepair"],
  "Vehicle Insurance": ["Vehicle Insurance", "تأمين المركبات", "InsuranceAgency"],
  "Vehicle Finance / Auto Loans": ["Vehicle Finance", "تمويل المركبات", "FinancialService"],
  "Towing & Roadside Assistance": ["Towing & Roadside Assistance", "سحب ومساعدة على الطريق", "AutomotiveBusiness"],
  "Vehicle Recovery / Transport Services": ["Vehicle Recovery / Transport Services", "خدمات إنقاذ ونقل المركبات", "AutomotiveBusiness"],
  "Car Modification & Accessories": ["Car Modification & Accessories", "تعديل وإكسسوارات السيارات", "AutomotiveBusiness"],
  "Other Automotive Business": ["Automotive Business", "نشاط تجاري للسيارات", "AutomotiveBusiness"],
};
export function sellerMetadata(seller, language = "en") {
  if (!seller) return { title: "", description: "", schemaType: "Person" };
  const category = text(seller.businessCategory);
  const isBusiness = Boolean(seller.isDealer || category || seller.isPlatform);
  const businessType = businessTypes[category];
  const type = seller.isPlatform ? (language === "ar" ? "سوق المركبات والمعدات" : "Vehicle & Equipment Marketplace")
    : businessType?.[language === "ar" ? 1 : 0] || category || (isBusiness ? (language === "ar" ? "نشاط تجاري للسيارات" : "Automotive Business") : (language === "ar" ? "بائع خاص" : "Private Seller"));
  const country = countryName(seller.countryIso, language);
  const location = [text(seller.city), country].filter(Boolean).join(", ");
  const name = text(seller.name) || "GulfInCart";
  return {
    title: `${name} – ${type}${country ? `${language === "ar" ? " في " : " in "}${country}` : ""} | GulfInCart`,
    description: descriptionFor(join(name, type), location, "", language, true),
    schemaType: !isBusiness ? "Person" : seller.isPlatform ? "Organization"
      : businessType?.[2] || "LocalBusiness",
  };
}

const originOf = (siteUrl) => {
  const url = new URL(siteUrl);
  if (url.hostname === "gulfincart.com") url.hostname = "www.gulfincart.com";
  return url.origin;
};
export function organizationSchema(siteUrl, description) {
  const origin = originOf(siteUrl);
  return { "@context": "https://schema.org", "@type": "Organization", "@id": `${origin}/#organization`,
    name: "GulfInCart", url: `${origin}/`, logo: `${origin}/logo-for-navbar.png`,
    description: text(description) || "Vehicles and equipment marketplace for the GCC." };
}
export function websiteSchema(siteUrl, countryCode = "bh", language = "en", description) {
  const origin = originOf(siteUrl);
  const url = `${origin}/${countryCode.toLowerCase()}${language === "ar" ? "?lang=ar" : ""}`;
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": `${url}#website`,
    name: "GulfInCart", url, inLanguage: language,
    publisher: { "@id": `${origin}/#organization` }, ...(description ? { description } : {}) };
}
export function sellerSchema(seller, siteUrl, canonicalPath, language = "en") {
  if (!seller) return null;
  const metadata = sellerMetadata(seller, language);
  const addressCountry = countryIso(seller.countryIso);
  const url = new URL(canonicalPath, originOf(siteUrl)).href;
  return { "@context": "https://schema.org", "@type": metadata.schemaType, "@id": `${url}#seller`,
    url, name: text(seller.name), description: metadata.description,
    ...(seller.phone ? { telephone: seller.phone } : {}),
    ...(seller.profileImage?.url ? { image: seller.profileImage.url } : {}),
    ...(metadata.schemaType !== "Person" && (seller.address || seller.city || addressCountry) ? {
      address: { "@type": "PostalAddress", ...(seller.address ? { streetAddress: seller.address } : {}),
        ...(seller.city ? { addressLocality: seller.city } : {}),
        ...(addressCountry ? { addressCountry } : {}) },
    } : {}),
  };
}
export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ name, url }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: url,
    })),
  };
}

export function listingSchema(listing, { url, name, category, currency }) {
  const info = listing.vehicleInfo || {};
  const brand = text(info.brand?.name || info.brandOther);
  const model = text(info.catalogModel?.name || info.catalogModelOther);
  const year = text(info.manufacturingYear);
  const identity = category === "SPECIAL_NUMBER" ? text(name)
    : join(year, brand, model, info.variantTrim) || text(name);
  const details = [info.bodyType, info.exteriorColor, info.fuelType, info.transmission]
    .map(text).filter(Boolean).join(", ");
  const description = [identity, details].filter(Boolean).join(". ");
  const image = [...new Set([
    listing.media?.featuredImage?.url,
    ...(listing.media?.images || []).map((photo) => photo?.url),
    ...(listing.media?.secondaryImages || []).map((photo) => photo?.url),
  ].filter((value) => typeof value === "string" && /^https?:\/\//i.test(value)))];
  const itemCondition = { NEW: "NewCondition", USED: "UsedCondition", CERTIFIED: "UsedCondition" }[listing.condition];
  const price = listing.pricing?.price;
  const priceCurrency = text(listing.pricing?.currency || currency).toUpperCase();
  const expiration = new Date(listing.expiresAt || 0).getTime();
  const unavailable = listing.isSold || listing.status === "EXPIRED" ||
    (expiration > 0 && expiration <= Date.now());
  const owner = listing.owner;
  const dealer = listing.listingSource === "DEALER_BUSINESS" && owner?.dealerProfile?.businessName;
  const platform = listing.createdByAdmin && listing.filledByAdmin?.isFilled !== true;
  const sellerName = text(platform ? "GulfInCart" : dealer || info.sellerName || owner?.fullName);
  const validPrice = (value) => Number.isFinite(Number(value)) && Number(value) > 0;
  const rates = listing.pricing?.rentalPrices;
  const rentalRates = [[rates?.daily, "DAY"], [rates?.weekly, "WEE"], [rates?.monthly, "MON"]]
    .filter(([rate]) => validPrice(rate));
  if (listing.listingType === "RENT" && !rentalRates.length && validPrice(price)) {
    // Older rental listings display their single stored price as a daily rate.
    rentalRates.push([price, "DAY"]);
  }
  const rentalPrices = rentalRates.map(([rate, unitCode]) => ({
    "@type": "UnitPriceSpecification",
    price: Number(rate),
    priceCurrency,
    unitCode,
  }));
  const sale = ["SALE", "SELL"].includes(listing.listingType) && validPrice(price);
  const rental = listing.listingType === "RENT" && rentalPrices.length > 0;
  const offer = /^[A-Z]{3}$/.test(priceCurrency) && (sale || rental);
  const vehicleType = category === "CAR" ? "Car" : "Vehicle";
  const schemaType = category === "SPECIAL_NUMBER" ? "Product"
    : sale ? [vehicleType, "Product"] : vehicleType;

  return {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: text(name),
    description,
    url,
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    ...(model && category !== "SPECIAL_NUMBER" ? { model } : {}),
    ...(/^\d{4}$/.test(year) && category !== "SPECIAL_NUMBER" ? { vehicleModelDate: year } : {}),
    ...(image.length ? { image } : {}),
    ...(itemCondition ? { itemCondition: `https://schema.org/${itemCondition}` } : {}),
    ...(offer ? {
      offers: {
        "@type": rental ? "OfferForLease" : "Offer", url,
        ...(sale ? { price: Number(price), priceCurrency } : {
          businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
          priceSpecification: rentalPrices,
        }),
        availability: unavailable ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
        ...(sellerName ? { seller: { "@type": platform || dealer ? "Organization" : "Person", name: sellerName } } : {}),
      },
    } : {}),
  };
}

export const serializeSchema = (schema) => JSON.stringify(schema).replace(/</g, "\\u003c");
