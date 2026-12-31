import { getUiAssetUrl } from "@/utils/uiAssets";

const s3Placeholder = (citySlug) => {
  return getUiAssetUrl(`ui/country/${citySlug}.webp`);
};

export const SERVICE_COUNTRY_META = {
  BH: { code: "+973", currency: "BHD", flag: "🇧🇭" },
  SA: { code: "+966", currency: "SAR", flag: "🇸🇦" },
  KW: { code: "+965", currency: "KWD", flag: "🇰🇼" },
  AE: { code: "+971", currency: "AED", flag: "🇦🇪" },
  OM: { code: "+968", currency: "OMR", flag: "🇴🇲" },
  QA: { code: "+974", currency: "QAR", flag: "🇶🇦" },
};

export const SERVICE_COUNTRIES = [
  {
    name: "Bahrain",
    iso2: "BH",
    slug: "bahrain",
    defaultCity: "Capital Governorate",
    cities: [
      { name: "Capital Governorate", imageUrl: s3Placeholder("capital-governorate") },
      { name: "Muharraq Governorate", imageUrl: s3Placeholder("muharraq-governorate") },
      { name: "Northern Governorate", imageUrl: s3Placeholder("northern-governorate") },
      { name: "Southern Governorate", imageUrl: s3Placeholder("southern-governorate") },
    ],
  },
  {
    name: "Saudi Arabia",
    iso2: "SA",
    slug: "saudi-arabia",
    defaultCity: "Riyadh",
    cities: [
      { name: "Riyadh", imageUrl: s3Placeholder("riyadh") },
      { name: "Makkah", imageUrl: s3Placeholder("makkah") },
      { name: "Madinah", imageUrl: s3Placeholder("madinah") },
      { name: "Eastern Province", imageUrl: s3Placeholder("eastern-province") },
      { name: "Al Qassim", imageUrl: s3Placeholder("al-qassim") },
      { name: "Asir", imageUrl: s3Placeholder("asir") },
      { name: "Tabuk", imageUrl: s3Placeholder("tabuk") },
      { name: "Ha'il", imageUrl: s3Placeholder("ha-il") },
      { name: "Northern Borders", imageUrl: s3Placeholder("northern-borders") },
      { name: "Jazan", imageUrl: s3Placeholder("jazan") },
      { name: "Najran", imageUrl: s3Placeholder("najran") },
      { name: "Al Bahah", imageUrl: s3Placeholder("al-bahah") },
      { name: "Al Jouf", imageUrl: s3Placeholder("al-jouf") },
    ],
  },
  {
    name: "United Arab Emirates",
    iso2: "AE",
    slug: "united-arab-emirates",
    defaultCity: "Abu Dhabi",
    cities: [
      { name: "Abu Dhabi", imageUrl: s3Placeholder("abu-dhabi") },
      { name: "Dubai", imageUrl: s3Placeholder("dubai") },
      { name: "Sharjah", imageUrl: s3Placeholder("sharjah") },
      { name: "Ajman", imageUrl: s3Placeholder("ajman") },
      { name: "Umm Al Quwain", imageUrl: s3Placeholder("umm-al-quwain") },
      { name: "Ras Al Khaimah", imageUrl: s3Placeholder("ras-al-khaimah") },
      { name: "Fujairah", imageUrl: s3Placeholder("fujairah") },
    ],
  },
  {
    name: "Kuwait",
    iso2: "KW",
    slug: "kuwait",
    defaultCity: "Al Asimah",
    cities: [
      { name: "Al Asimah", imageUrl: s3Placeholder("al-asimah") },
      { name: "Hawalli", imageUrl: s3Placeholder("hawalli") },
      { name: "Farwaniya", imageUrl: s3Placeholder("farwaniya") },
      { name: "Ahmadi", imageUrl: s3Placeholder("ahmadi") },
      { name: "Jahra", imageUrl: s3Placeholder("jahra") },
      { name: "Mubarak Al Kabeer", imageUrl: s3Placeholder("mubarak-al-kabeer") },
    ],
  },
  {
    name: "Oman",
    iso2: "OM",
    slug: "oman",
    defaultCity: "Muscat",
    cities: [
      { name: "Muscat", imageUrl: s3Placeholder("muscat") },
      { name: "Dhofar", imageUrl: s3Placeholder("dhofar") },
      { name: "Musandam", imageUrl: s3Placeholder("musandam") },
      { name: "Al Buraimi", imageUrl: s3Placeholder("al-buraimi") },
      { name: "Al Dakhiliyah", imageUrl: s3Placeholder("al-dakhiliyah") },
      { name: "North Al Batinah", imageUrl: s3Placeholder("north-al-batinah") },
      { name: "South Al Batinah", imageUrl: s3Placeholder("south-al-batinah") },
      { name: "North Al Sharqiyah", imageUrl: s3Placeholder("north-al-sharqiyah") },
      { name: "South Al Sharqiyah", imageUrl: s3Placeholder("south-al-sharqiyah") },
      { name: "Al Dhahirah", imageUrl: s3Placeholder("al-dhahirah") },
      { name: "Al Wusta", imageUrl: s3Placeholder("al-wusta") },
    ],
  },
  {
    name: "Qatar",
    iso2: "QA",
    slug: "qatar",
    defaultCity: "Doha",
    cities: [
      { name: "Doha", imageUrl: s3Placeholder("doha") },
      { name: "Al Rayyan", imageUrl: s3Placeholder("al-rayyan") },
      { name: "Al Wakrah", imageUrl: s3Placeholder("al-wakrah") },
      { name: "Al Khor", imageUrl: s3Placeholder("al-khor") },
      { name: "Al Daayen", imageUrl: s3Placeholder("al-daayen") },
      { name: "Umm Salal", imageUrl: s3Placeholder("umm-salal") },
      { name: "Al Shamal", imageUrl: s3Placeholder("al-shamal") },
      { name: "Al Shahaniya", imageUrl: s3Placeholder("al-shahaniya") },
    ],
  },
];

export const findServiceCountryByIso = (countryIso) => {
  if (!countryIso) return null;

  return (
    SERVICE_COUNTRIES.find(
      (country) => country.iso2.toLowerCase() === countryIso.toLowerCase()
    ) || null
  );
};

export const findServiceCountryByName = (countryName) => {
  if (!countryName) return null;

  const normalizedCountryName = String(countryName).trim().toLowerCase();

  return (
    SERVICE_COUNTRIES.find(
      (country) => country.name.toLowerCase() === normalizedCountryName
    ) || null
  );
};

export const findServiceCity = (countryIso, cityName) => {
  const country = findServiceCountryByIso(countryIso);

  if (!country || !cityName) return null;

  return country.cities.find((city) => city.name === cityName) || null;
};

export const getServiceCountryCode = (countryIso) =>
  SERVICE_COUNTRY_META[countryIso]?.code || "";

export const getServiceCountryCurrency = (countryIso) =>
  SERVICE_COUNTRY_META[countryIso]?.currency || "BHD";

export const getServiceCountryCurrencyByName = (countryName) =>
  getServiceCountryCurrency(findServiceCountryByName(countryName)?.iso2);

export const formatServicePrice = (
  value,
  {
    countryIso,
    countryName,
    currency,
    listingType,
    rentalPrices,
    fallback = "Price on request",
    emptyFallback = fallback,
    language = "en",
  } = {}
) => {
  const resolvedCurrency =
    currency ||
    (countryIso ? getServiceCountryCurrency(countryIso) : "") ||
    (countryName ? getServiceCountryCurrencyByName(countryName) : "") ||
    "BHD";

  if (listingType === "RENT") {
    const rentalLabels = formatRentalPriceLines(rentalPrices, resolvedCurrency, language);
    if (rentalLabels.length) return rentalLabels.join(", ");
  }

  if (value === null || value === undefined || value === "") return emptyFallback;

  const price = Number(value);
  if (!Number.isFinite(price)) return fallback;

  const suffix = listingType === "RENT" ? (language === "ar" ? " / يوم" : "/day") : "";

  return `${resolvedCurrency} ${price.toLocaleString("en-US")}${suffix}`;
};

export const getServicePriceParts = (
  value,
  {
    countryIso,
    countryName,
    currency,
    listingType,
    rentalPrices,
    fallback = "Price on request",
    emptyFallback = fallback,
    language = "en",
  } = {}
) => {
  const resolvedCurrency =
    currency ||
    (countryIso ? getServiceCountryCurrency(countryIso) : "") ||
    (countryName ? getServiceCountryCurrencyByName(countryName) : "") ||
    "BHD";

  if (listingType === "RENT") {
    const rentalLabels = formatRentalPriceLines(rentalPrices, resolvedCurrency, language);
    if (rentalLabels.length) {
      const [primary, ...secondary] = rentalLabels;
      return { primary, secondary, isRental: true };
    }
  }

  if (value === null || value === undefined || value === "") {
    return { primary: emptyFallback, secondary: [], isRental: false };
  }

  const price = Number(value);
  if (!Number.isFinite(price)) {
    return { primary: fallback, secondary: [], isRental: false };
  }

  return {
    primary: `${resolvedCurrency} ${price.toLocaleString("en-US")}${
      listingType === "RENT" ? (language === "ar" ? " / يوم" : " / day") : ""
    }`,
    secondary: [],
    isRental: false,
  };
};

export const RENTAL_PERIODS = [
  { key: "daily", label: "Daily", suffix: "day" },
  { key: "weekly", label: "Weekly", suffix: "week" },
  { key: "monthly", label: "Monthly", suffix: "month" },
];

export const formatRentalPriceLines = (rentalPrices = {}, currency = "BHD", language = "en") =>
  RENTAL_PERIODS.map(({ key, suffix }) => {
    const price = Number(rentalPrices?.[key]);
    return Number.isFinite(price) && price > 0
      ? `${currency} ${price.toLocaleString("en-US")} / ${language === "ar" ? ({ day: "يوم", week: "أسبوع", month: "شهر" })[suffix] : suffix}`
      : null;
  }).filter(Boolean);

const SERVICE_COUNTRY_FLAGS = {
  BH: "\u{1F1E7}\u{1F1ED}",
  SA: "\u{1F1F8}\u{1F1E6}",
  KW: "\u{1F1F0}\u{1F1FC}",
  AE: "\u{1F1E6}\u{1F1EA}",
  OM: "\u{1F1F4}\u{1F1F2}",
  QA: "\u{1F1F6}\u{1F1E6}",
};

export const getServiceCountryFlag = (countryIso) =>
  SERVICE_COUNTRY_FLAGS[countryIso] || "";

export const getDefaultCityForCountry = (country) => {
  if (!country) return null;

  return (
    country.cities.find((city) => city.name === country.defaultCity) ||
    country.cities[0] ||
    null
  );
};
