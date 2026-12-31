import { buggyFormConfig } from "@/modules/vehicleListing/config/categoryForms/buggyForm.config";
import { caravanFormConfig } from "@/modules/vehicleListing/config/categoryForms/caravanForm.config";
import { commercialFormConfig } from "@/modules/vehicleListing/config/categoryForms/commercialForm.config";
import { heavyEquipmentFormConfig } from "@/modules/vehicleListing/config/categoryForms/heavyEquipmentForm.config";
import { specialNumberFormConfig } from "@/modules/vehicleListing/config/categoryForms/specialNumberForm.config";
import { getUiAssetUrl } from "@/utils/uiAssets";

// Keep search and category filters aligned with listing forms and server validation.
const MAX_MODEL_YEAR = new Date().getFullYear() + 1;

export const CATEGORY_KEYS = {
  CARS: "cars",
  BIKES: "motorcycles",
  COMMERCIAL: "commercial-vehicles",
  HEAVY: "heavy-equipments",
  BUGGY: "buggy",
  CARAVAN: "caravan",
  SPECIAL_NUMBER: "special-number",
  DEALERS: "showrooms-dealers",
};

const CATEGORY_SEARCH_SLUGS = {
  [CATEGORY_KEYS.CARS]: "cars",
  [CATEGORY_KEYS.BIKES]: "motorcycles",
  [CATEGORY_KEYS.COMMERCIAL]: "commercial-vehicles",
  [CATEGORY_KEYS.HEAVY]: "heavy-equipment",
  [CATEGORY_KEYS.BUGGY]: "buggies",
  [CATEGORY_KEYS.CARAVAN]: "caravans",
  [CATEGORY_KEYS.SPECIAL_NUMBER]: "special-number",
  [CATEGORY_KEYS.DEALERS]: "showroom-and-dealer",
};

export const ADVERTISEMENT_SEARCH_SLUG = "advertisement";

export const CANONICAL_CATEGORY_ORDER = [
  CATEGORY_KEYS.CARS,
  CATEGORY_KEYS.BIKES,
  CATEGORY_KEYS.COMMERCIAL,
  CATEGORY_KEYS.HEAVY,
  CATEGORY_KEYS.BUGGY,
  CATEGORY_KEYS.CARAVAN,
  CATEGORY_KEYS.SPECIAL_NUMBER,
];

export const SEARCH_CATEGORY_ORDER = [
  ...CANONICAL_CATEGORY_ORDER,
  CATEGORY_KEYS.DEALERS,
];

const categoryDisplayLabels = {
  [CATEGORY_KEYS.CARS]: "Cars",
  [CATEGORY_KEYS.BIKES]: "Motorcycles",
  [CATEGORY_KEYS.COMMERCIAL]: "Commercial Vehicles",
  [CATEGORY_KEYS.HEAVY]: "Heavy Equipment",
  [CATEGORY_KEYS.BUGGY]: "Buggies",
  [CATEGORY_KEYS.CARAVAN]: "Caravans",
  [CATEGORY_KEYS.SPECIAL_NUMBER]: "Special Numbers",
  [CATEGORY_KEYS.DEALERS]: "Showrooms and Dealers",
};

const vehicleFormTypeCategoryKeys = {
  CAR: CATEGORY_KEYS.CARS,
  MOTORBIKE: CATEGORY_KEYS.BIKES,
  COMMERCIAL: CATEGORY_KEYS.COMMERCIAL,
  HEAVY_EQUIPMENT: CATEGORY_KEYS.HEAVY,
  BUGGY: CATEGORY_KEYS.BUGGY,
  CARAVAN: CATEGORY_KEYS.CARAVAN,
  SPECIAL_NUMBER: CATEGORY_KEYS.SPECIAL_NUMBER,
};

const normalizeSearchToken = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getCanonicalCategoryLabel = (categoryKey, fallback = "") =>
  categoryDisplayLabels[categoryKey] || fallback;

export const getCategoryDisplayLabel = (category = {}) => {
  const categoryKey =
    vehicleFormTypeCategoryKeys[category.vehicleFormType] ||
    resolveSearchCategoryKey(category.key || category.value || category.label || category.name);

  return getCanonicalCategoryLabel(categoryKey, category.label || category.name || "");
};

export const getCategoryOrderIndex = (category = {}) => {
  const categoryKey =
    vehicleFormTypeCategoryKeys[category.vehicleFormType] ||
    resolveSearchCategoryKey(category.key || category.value || category.label || category.name);
  const index = SEARCH_CATEGORY_ORDER.indexOf(categoryKey);

  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
};

export const sortCategoriesByCanonicalOrder = (categories = []) =>
  [...categories].sort((first, second) => {
    const orderDifference = getCategoryOrderIndex(first) - getCategoryOrderIndex(second);

    if (orderDifference !== 0) return orderDifference;

    return String(first.label || first.name || "").localeCompare(
      String(second.label || second.name || ""),
    );
  });

const FEATURED_SEARCH_ICON_BASE_URL = getUiAssetUrl("ui/search/featured");

const featuredSearchFeatureOptions = [
  ["Air Conditioning", "air-conditioning"],
  ["Climate Control", "climate-control"],
  ["Rear AC", "rear-ac"],
  ["Leather Seats", "leather-seats"],
  ["Fabric Seats", "fabric-seats"],
  ["Power Seats", "power-seats"],
  ["Heated Seats", "heated-seats"],
  ["Ventilated Seats", "ventilated-seats"],
  ["Memory Seats", "memory-seats"],
  ["Keyless Entry", "keyless-entry"],
  ["Push Button", "push-button"],
  ["Remote Engine", "remote-engine"],
  ["Power Windows", "power-window"],
  ["Power Door", "power-door"],
  ["Power Tailgate", "power-tailgate"],
  ["Sunroof", "sunroof"],
  ["Panoramic Sunroof", "panoramic-sunroof"],
  ["Cruise Control", "cruise-control"],
  ["Adaptive Cruise Control", "adaptive-cruise-control"],
  ["Steering Controls", "steering-control"],
  ["Wireless Charger", "wireless-charger"],
  ["Traffic Sign Recognition", "traffic-sign-recognition"],
  ["Apple CarPlay", "apple-carplay"],
  ["Android Auto", "android-auto"],
  ["Bluetooth", "bluetooth"],
  ["Touchscreen Display", "touchscreen-display"],
  ["Digital Cluster", "digital-cluster"],
  ["Sound System", "sound-system"],
  ["Rear Entertainment", "rear-entertainment"],
  ["Head-Up Display", "head-up-display"],
].map(([label, fileName]) => ({
  value: normalizeSearchToken(label),
  label,
  imageUrl: `${FEATURED_SEARCH_ICON_BASE_URL}/${fileName}.webp`,
}));

const searchCategoryAliases = {
  car: CATEGORY_KEYS.CARS,
  cars: CATEGORY_KEYS.CARS,
  vehicle: CATEGORY_KEYS.CARS,
  vehicles: CATEGORY_KEYS.CARS,
  suv: CATEGORY_KEYS.CARS,
  sedan: CATEGORY_KEYS.CARS,
  buggy: CATEGORY_KEYS.BUGGY,
  buggies: CATEGORY_KEYS.BUGGY,
  caravan: CATEGORY_KEYS.CARAVAN,
  caravans: CATEGORY_KEYS.CARAVAN,
  carvaan: CATEGORY_KEYS.CARAVAN,
  carvaans: CATEGORY_KEYS.CARAVAN,
  "special-number": CATEGORY_KEYS.SPECIAL_NUMBER,
  "special-numbers": CATEGORY_KEYS.SPECIAL_NUMBER,
  "special-number-plate": CATEGORY_KEYS.SPECIAL_NUMBER,
  "number-plate": CATEGORY_KEYS.SPECIAL_NUMBER,
  showroom: CATEGORY_KEYS.DEALERS,
  showrooms: CATEGORY_KEYS.DEALERS,
  dealer: CATEGORY_KEYS.DEALERS,
  dealers: CATEGORY_KEYS.DEALERS,
  advertisement: CATEGORY_KEYS.DEALERS,
  advertisements: CATEGORY_KEYS.DEALERS,
  "showrooms-dealers": CATEGORY_KEYS.DEALERS,
  "showroom-dealer": CATEGORY_KEYS.DEALERS,
  "showroom-and-dealer": CATEGORY_KEYS.DEALERS,
  "showrooms-and-dealer": CATEGORY_KEYS.DEALERS,
  "showrooms-and-dealers": CATEGORY_KEYS.DEALERS,

  motercycle: CATEGORY_KEYS.BIKES,
  motercycles: CATEGORY_KEYS.BIKES,
  motorcycle: CATEGORY_KEYS.BIKES,
  motorcycles: CATEGORY_KEYS.BIKES,

  commercial: CATEGORY_KEYS.COMMERCIAL,
  "commercial-vehicle": CATEGORY_KEYS.COMMERCIAL,
  "commercial-vehicles": CATEGORY_KEYS.COMMERCIAL,
  truck: CATEGORY_KEYS.COMMERCIAL,
  trucks: CATEGORY_KEYS.COMMERCIAL,
  bus: CATEGORY_KEYS.COMMERCIAL,
  buses: CATEGORY_KEYS.COMMERCIAL,
  "cargo-van": CATEGORY_KEYS.COMMERCIAL,
  "delivery-van": CATEGORY_KEYS.COMMERCIAL,
  "flatbed-truck": CATEGORY_KEYS.COMMERCIAL,
  "tipper-truck": CATEGORY_KEYS.COMMERCIAL,

  equipment: CATEGORY_KEYS.HEAVY,
  equipments: CATEGORY_KEYS.HEAVY,
  "heavy-equipment": CATEGORY_KEYS.HEAVY,
  "heavy-equipments": CATEGORY_KEYS.HEAVY,
  excavator: CATEGORY_KEYS.HEAVY,
  crane: CATEGORY_KEYS.HEAVY,
  loader: CATEGORY_KEYS.HEAVY,
  "wheel-loader": CATEGORY_KEYS.HEAVY,
  bulldozer: CATEGORY_KEYS.HEAVY,
  forklift: CATEGORY_KEYS.HEAVY,
  grader: CATEGORY_KEYS.HEAVY,
  "backhoe-loader": CATEGORY_KEYS.HEAVY,
  jcb: CATEGORY_KEYS.HEAVY,
};

export const listingTypeOptions = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "rental", label: "Rental" },
];

export const conditionOptions = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" }
];

export const transmissionOptions = [
  { value: "automatic", label: "Automatic" },
  { value: "manual", label: "Manual" },
  { value: "cvt", label: "CVT" },
  { value: "semi-automatic", label: "Semi Automatic" },
];

export const fuelOptions = [
  { value: "diesel", label: "Diesel" },
  { value: "petrol", label: "Petrol" },
  { value: "electric", label: "Electric" },
  { value: "hybrid", label: "Hybrid" },
  { value: "plug-in-hybrid", label: "Plug In Hybrid" },
];

export const sellerTypeOptions = [
  { value: "dealer", label: "Dealer" },
  { value: "owner", label: "Individual" },
];

const findField = (config, name) =>
  [...(config.vehicleInfoFields || []), ...(config.specsFields || [])].find(
    (field) => field.name === name,
  );

const fieldOptions = (config, name) => findField(config, name)?.options || [];

const featureOptions = (config, groups = []) =>
  (config.featureGroups || [])
    .filter((group) => !groups.length || groups.includes(group.key))
    .flatMap((group) => group.options || []);

const withCounts = (options, counts = []) =>
  options.map((option, index) => ({
    value:
      typeof option === "string"
        ? option.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
        : option.value,
    label: typeof option === "string" ? option : option.label,
    count: counts[index],
  }));

const carBodyTypeOptions = [
  "Sedan",
  "Hatchback",
  "SUV",
  "Crossover",
  "Coupe",
  "Convertible",
  "Wagon",
  "Pickup",
  "MPV",
  "Minivan",
  "Van",
  "Fastback",
  "Liftback",
  "Roadster",
  "Targa",
  "Chassis Cab",
];

const bikeCategoryOptions = [
  "Sport Bike",
  "Naked Bike",
  "Super Sport",
  "Cruiser",
  "Touring Bike",
  "Adventure Bike (ADV)",
  "Dual Sport",
  "Enduro",
  "Motocross",
  "Dirt Bike",
  "Supermoto",
  "Street Bike",
  "Cafe Racer",
  "Scrambler",
  "Bobber",
  "Chopper",
  "Scooter",
  "Maxi Scooter",
  "Moped",
  "Underbone",
  "Electric Motorcycle",
  "Electric Scooter",
  "Mini Bike",
  "Pocket Bike",
  "ATV / Quad Bike",
  "Sidecar Motorcycle",
];

const commercialBodyTypeOptions = [
  "Ambulance Body",
  "Box Body",
  "Bus Body",
  "Cargo Body",
  "Car Carrier",
  "Car Transporter",
  "Chassis Cab",
  "Coach Body",
  "Container Body",
  "Crew Cab",
  "Curtain Side",
  "Dropside",
  "Dump Body",
  "Flatbed",
  "Food Truck Body",
  "High Roof Van",
  "Insulated Body",
  "Low Roof Van",
  "Luton Body",
  "Mixer Body",
  "Panel Van",
  "Passenger Van",
  "Platform Body",
  "Refrigerated Body",
  "Service Body",
  "Sleeper Cab",
  "Stake Body",
  "Standard Cab",
  "Wheel Lift Body",
];

const heavyEquipmentTypeOptions = [
  "Articulated Dump Truck",
  "Asphalt Distributor",
  "Asphalt Paver",
  "Backhoe Loader",
  "Boom Lift",
  "Bulldozer",
  "Cold Planer",
  "Compact Track Loader",
  "Compactor",
  "Concrete Batching Plant",
  "Concrete Mixer",
  "Concrete Pump",
  "Crawler Crane",
  "Crawler Loader",
  "Directional Drill",
  "Drilling Rig",
  "Excavator",
  "Forklift",
  "Generator",
  "Mini Tractor",
  "Mobile Crane",
  "Motor Grader",
  "Power Tiller",
  "Reach Stacker",
  "Road Roller",
  "Scissor Lift",
  "Skid Steer Loader",
  "Telehandler",
  "Tower Crane",
  "Tractor",
  "Trencher",
  "Truck-Mounted Crane",
  "Water Bowser",
  "Wheel Loader",
  "Wheel Tractor Scraper",
];

const buggyTypeOptions = [
  "All-Terrain Vehicle (ATV)",
  "Amphibious Buggy",
  "Beach Buggy",
  "Dune Buggy",
  "Go-Kart",
  "Golf Buggy",
  "Off-Road Buggy",
  "Recreational Buggy",
  "Side-by-Side (SxS)",
  "Sport UTV",
  "Utility Task Vehicle (UTV)",
  "Youth ATV",
];

const caravanTypeOptions = [
  "Camper Trailer",
  "Expandable Caravan",
  "Fifth Wheel",
  "Off-Road Caravan",
  "Pop-Top Caravan",
  "Teardrop Trailer",
  "Toy Hauler",
  "Travel Trailer",
];

export const BODY_COLOR_IMAGE_BASE_URL =
  getUiAssetUrl("ui/search/body-color");

const bodyColorLabels = [
  "White",
  "Pearl White",
  "Silver",
  "Grey",
  "Dark Grey",
  "Black",
  "Blue",
  "Light Blue",
  "Dark Blue",
  "Red",
  "Maroon",
  "Orange",
  "Yellow",
  "Gold",
  "Champagne",
  "Brown",
  "Beige",
  "Green",
  "Dark Green",
  "Purple",
  "Pink",
  "Turquoise",
  "Copper",
  "Bronze",
  "Matte Grey",
  "Two-Tone",
  "Other",
];

const getBodyColorSlug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getBodyColorImageUrl = (value) =>
  `${BODY_COLOR_IMAGE_BASE_URL}/${getBodyColorSlug(value)}.webp`;

export const bodyColorOptions = bodyColorLabels.map((label) => {
  const value = getBodyColorSlug(label);

  return {
    value,
    label,
    imageUrl: getBodyColorImageUrl(value),
  };
});

export const sortOptions = [
  { value: "relevance", label: "Relevant" },
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-low", label: "Price Low" },
  { value: "price-high", label: "Price High" },
  { value: "mileage-low", label: "Mileage Low" },
];

export const searchCategories = {
  [CATEGORY_KEYS.CARS]: {
    label: "Vehicles",
    singularLabel: "vehicle",
    backendParentCategory: "VEHICLE",
    backendCategoryNames: ["Cars"],
    searchPlaceholder: "Search vehicles, equipment, brands, dealers...",
    emptyTitle: "No vehicles match these filters",
    typeFilterLabel: "Body Type",
    cardImageFallbacks: ["/images/car1.png", "/images/car2.png", "/images/car3.png", "/images/car4.png"],
    typeOptions: carBodyTypeOptions,
    filterGroups: [
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "budget", label: "Budget", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 350000, step: 1000, valuePrefix: "BHD ", minCaption: "Min Budget", maxCaption: "Max Budget", showInputs: true },
      { key: "modelYear", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "Year", maxCaption: "Year", useGrouping: false },
      { key: "fuelType", label: "Fuel Type", kind: "multi", queryKey: "fuelType", options: fuelOptions },
      { key: "mileage", label: "Mileage", kind: "range", minKey: "minMileage", maxKey: "maxMileage", min: 0, max: 400000, step: 1000, minCaption: "Min Mileage", maxCaption: "Max Mileage", valueSuffix: " km", showInputs: true },
      { key: "bodyType", label: "Body Type", kind: "body-icons", queryKey: "type" },
      { key: "transmission", label: "Transmission", kind: "multi", queryKey: "transmission", options: transmissionOptions },
      {
        key: "colors",
        label: "Colours",
        kind: "car-colors",
        queryKey: "color",
        options: bodyColorOptions,
      },
      {
        key: "features",
        label: "Features",
        kind: "feature-icons",
        queryKey: "features",
        options: featuredSearchFeatureOptions,
      },
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: [{ value: "new", label: "New" }, { value: "used", label: "Used" }] },
      { key: "seats", label: "Seating Capacity", kind: "multi", queryKey: "seats", options: ["2 Seater", "3 Seater", "4 Seater", "5 Seater", "6 Seater", "7 Seater", "8 Seater", "9 Seater", "10 Seater"] },
    ],
  },

  [CATEGORY_KEYS.BIKES]: {
    label: "Motorcycles",
    singularLabel: "motorcycle",
    backendParentCategory: "VEHICLE",
    backendCategoryNames: ["Motorcycles", "Motorcycle", "Motercycle", "Motercycles"],
    searchPlaceholder: "Search motorcycles by brand, model or category...",
    emptyTitle: "No motorcycles match these filters",
    typeFilterLabel: "Motorcycle Type",
    cardImageFallbacks: ["/images/img1.png", "/images/img2.png", "/images/img3.png", "/images/img4.png"],
    typeOptions: bikeCategoryOptions,
    filterGroups: [
      { key: "type", label: "Motorcycle Type", kind: "multi", queryKey: "type" },
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "price", label: "Price Range", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 75000, step: 250, valuePrefix: "BHD " },
      { key: "year", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "From", maxCaption: "To", useGrouping: false },
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: [{ value: "new", label: "New" }, { value: "used", label: "Used" }] },
      { key: "fuelType", label: "Fuel Type", kind: "multi", queryKey: "fuelType", options: ["Petrol", "Electric"] },
      { key: "mileage", label: "Mileage", kind: "range", minKey: "minMileage", maxKey: "maxMileage", min: 0, max: 1500, step: 5, valueSuffix: " km" },
      { key: "engine", label: "Engine Capacity", kind: "range", minKey: "minEngine", maxKey: "maxEngine", min: 50, max: 3000, step: 50, valueSuffix: " cc" },
      { key: "transmission", label: "Transmission", kind: "multi", queryKey: "transmission", options: transmissionOptions },
      { key: "power", label: "Horsepower", kind: "range", minKey: "minHp", maxKey: "maxHp", min: 5, max: 350, step: 5, valueSuffix: " hp" },
      {
        key: "features",
        label: "Features",
        kind: "multi",
        queryKey: "features",
        options: ["ABS", "Traction Control", "Quick Shifter", "Cruise Control", "Bluetooth Connectivity", "GPS Navigation", "LED Headlights", "LED Tail Lights", "USB Charging Port", "Digital Instrument Cluster", "Heated Grips", "Keyless Start", "Riding Modes", "Wheelie Control", "Cornering ABS", "Slipper Clutch", "Adjustable Suspension", "Mobile App Connectivity", "Smart Key", "Ride-by-Wire", "Launch Control", "Cornering Lights", "Tire Pressure Monitor", "Engine Braking Control", "Shift Light", "Center Stand", "Underseat Storage", "Windscreen", "Panniers / Side Cases", "Top Box", "Hand Guards", "Crash Bars"],
      },
      { key: "driveType", label: "Drive Type", kind: "multi", queryKey: "driveType", options: ["Chain", "Belt", "Shaft"] },
    ],
  },

  [CATEGORY_KEYS.COMMERCIAL]: {
    label: "Commercial Vehicles",
    singularLabel: "commercial vehicle",
    backendParentCategory: "VEHICLE",
    backendCategoryNames: ["Commercial Vehicles"],
    searchPlaceholder: "Search commercial vehicles by brand, body type or duty...",
    emptyTitle: "No commercial vehicles match these filters",
    typeFilterLabel: "Body Type",
    cardImageFallbacks: ["/images/car5.png", "/images/car6.png", "/images/img5.png", "/images/img6.png"],
    typeOptions: commercialBodyTypeOptions,
    filterGroups: [
      { key: "type", label: "Body Type", kind: "multi", queryKey: "type" },
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "price", label: "Price Range", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 500000, step: 1000, valuePrefix: "BHD " },
      { key: "year", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "From", maxCaption: "To", useGrouping: false },
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: [{ value: "new", label: "New" }, { value: "used", label: "Used" }] },
      { key: "fuelType", label: "Fuel Type", kind: "multi", queryKey: "fuelType", options: ["Diesel", "Petrol", "Electric", "Hybrid", "CNG", "LNG"] },
      { key: "mileage", label: "Mileage", kind: "range", minKey: "minMileage", maxKey: "maxMileage", min: 0, max: 750000, step: 5000, valueSuffix: " km" },
      { key: "grossWeight", label: "Gross Vehicle Weight (kg)", kind: "range", minKey: "minGvw", maxKey: "maxGvw", min: 0, max: 70000, step: 500, valueSuffix: " kg", showInputs: true },
      { key: "transmission", label: "Transmission", kind: "multi", queryKey: "transmission", options: ["Manual", "Automatic", "Automated Manual (AMT)", "Semi-Automatic"] },
      { key: "enginePower", label: "Engine Power", kind: "range", minKey: "minHp", maxKey: "maxHp", min: 50, max: 1100, step: 10, valueSuffix: " hp" },
      {
        key: "features",
        label: "Features",
        kind: "multi",
        queryKey: "features",
        options: featureOptions(commercialFormConfig, ["features"]),
      },
      { key: "driveConfiguration", label: "Drive Configuration", kind: "multi", queryKey: "driveConfiguration", options: ["4x2", "4x4", "6x2", "6x4", "6x6", "8x4", "8x6", "8x8"] },
    ],
  },

  [CATEGORY_KEYS.HEAVY]: {
    label: "Heavy Equipment",
    singularLabel: "heavy equipment",
    backendParentCategory: "EQUIPMENT",
    backendCategoryNames: ["Heavy Equipment", "Heavy Equipments"],
    searchPlaceholder: "Search equipment, brands, dealers or equipment names...",
    emptyTitle: "No heavy equipment matches these filters",
    typeFilterLabel: "Equipment Type",
    cardImageFallbacks: ["/images/img3.png", "/images/img4.png", "/images/img5.png", "/images/img6.png"],
    typeOptions: heavyEquipmentTypeOptions,
    filterGroups: [
      { key: "type", label: "Equipment Type", kind: "multi", queryKey: "type" },
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "price", label: "Price Range", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 750000, step: 1000, valuePrefix: "BHD " },
      { key: "year", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "From", maxCaption: "To", useGrouping: false },
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: conditionOptions },
      { key: "fuelType", label: "Fuel Type", kind: "multi", queryKey: "fuelType", options: ["Diesel", "Petrol", "Electric", "Hybrid"] },
      { key: "hours", label: "Operating Hours", kind: "range", minKey: "minHours", maxKey: "maxHours", min: 0, max: 40000, step: 100, valueSuffix: " hrs" },
      { key: "weight", label: "Operating Weight", kind: "range", minKey: "minGvw", maxKey: "maxGvw", min: 500, max: 200000, step: 500, valueSuffix: " kg" },
      { key: "transmission", label: "Transmission", kind: "multi", queryKey: "transmission", options: ["Hydrostatic", "Automatic", "Manual", "Powershift"] },
      { key: "power", label: "Engine Power", kind: "range", minKey: "minHp", maxKey: "maxHp", min: 20, max: 1200, step: 10, valueSuffix: " hp" },
      {
        key: "features",
        label: "Features",
        kind: "multi",
        queryKey: "features",
        options: featureOptions(heavyEquipmentFormConfig, ["features"]),
      },
      { key: "drive", label: "Drive Type", kind: "multi", queryKey: "driveType", options: ["Tracked", "Wheeled", "4WD", "AWD"] },
    ],
  },

  [CATEGORY_KEYS.BUGGY]: {
    label: "Buggies",
    singularLabel: "buggy",
    backendParentCategory: "VEHICLE",
    backendCategoryNames: [buggyFormConfig.label, "Buggy"],
    backendVehicleFormTypes: [buggyFormConfig.key],
    searchPlaceholder: "Search commercial vehicles...",
    emptyTitle: "No buggy listings match these filters",
    typeFilterLabel: "Buggy Type",
    cardImageFallbacks: ["/images/car1.png", "/images/car2.png", "/images/car3.png", "/images/car4.png"],
    typeOptions: withCounts(buggyTypeOptions),
    filterGroups: [
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: withCounts(["New", "Used"], [42, 204]) },
      { key: "price", label: "Price (BHD)", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 60000, step: 500, valuePrefix: "BHD ", minCaption: "MIN", maxCaption: "MAX" },
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "year", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "From", maxCaption: "To", useGrouping: false },
      { key: "type", label: "Buggy Type", kind: "multi", queryKey: "type", options: withCounts(buggyTypeOptions) },
      { key: "transmission", label: "Transmission", kind: "multi", queryKey: "transmission", options: fieldOptions(buggyFormConfig, "transmission") },
      { key: "driveType", label: "Drive Type", kind: "multi", queryKey: "driveType", options: fieldOptions(buggyFormConfig, "driveType") },
      { key: "seatingCapacity", label: "Seating Capacity", kind: "multi", queryKey: "seatingCapacity", options: fieldOptions(buggyFormConfig, "seatingCapacity") },
    ],
  },

  [CATEGORY_KEYS.CARAVAN]: {
    label: "Caravans",
    singularLabel: "caravan",
    backendParentCategory: "EQUIPMENT",
    backendCategoryNames: [caravanFormConfig.label, "Caravan", "Carvaan"],
    backendVehicleFormTypes: [caravanFormConfig.key],
    searchPlaceholder: "Search caravans...",
    emptyTitle: "No caravan listings match these filters",
    typeFilterLabel: "Caravan Type",
    cardImageFallbacks: ["/images/car5.png", "/images/car6.png", "/images/img5.png", "/images/img6.png"],
    typeOptions: withCounts(caravanTypeOptions),
    filterGroups: [
      { key: "condition", label: "Condition", kind: "multi", queryKey: "condition", options: withCounts(["New", "Used"], [42, 144]) },
      { key: "price", label: "Price Range (BHD)", kind: "range", minKey: "minPrice", maxKey: "maxPrice", min: 0, max: 1500, step: 10, valuePrefix: "BHD ", minCaption: "Min Price", maxCaption: "Max Price", showInputs: true },
      { key: "brand", label: "Brand", kind: "dynamic-brand", queryKey: "brand" },
      { key: "year", label: "Model Year", kind: "range", minKey: "minYear", maxKey: "maxYear", min: 1980, max: MAX_MODEL_YEAR, step: 1, minCaption: "From", maxCaption: "To", useGrouping: false },
      { key: "type", label: "Caravan Type", kind: "multi", queryKey: "type", options: withCounts(caravanTypeOptions) },
      { key: "sleepingCapacity", label: "Sleeping Capacity", kind: "multi", queryKey: "sleepingCapacity", options: fieldOptions(caravanFormConfig, "sleepingCapacity") },
      { key: "axleType", label: "Axles", kind: "multi", queryKey: "axleType", options: fieldOptions(caravanFormConfig, "numberOfAxles") },
    ],
  },

  [CATEGORY_KEYS.SPECIAL_NUMBER]: {
    label: "Special Numbers",
    singularLabel: "special number",
    backendParentCategory: "VEHICLE",
    backendCategoryNames: [specialNumberFormConfig.label, "Special Number"],
    backendVehicleFormTypes: [specialNumberFormConfig.key],
    searchPlaceholder: "Search special numbers, plate numbers, or patterns...",
    emptyTitle: "No special numbers match these filters",
    typeFilterLabel: "Plate Type",
    cardImageFallbacks: ["/images/car1.png", "/images/car2.png", "/images/car3.png", "/images/car4.png"],
    typeOptions: fieldOptions(specialNumberFormConfig, "plateType"),
    filterGroups: [
      { key: "plateType", label: "Plate Type", kind: "multi", queryKey: "plateType", options: fieldOptions(specialNumberFormConfig, "plateType") },
      { key: "plateCategory", label: "Plate Category", kind: "multi", queryKey: "plateCategory", options: fieldOptions(specialNumberFormConfig, "plateCategory") },
      { key: "numberLength", label: "Number Length", kind: "multi", queryKey: "numberLength", options: fieldOptions(specialNumberFormConfig, "numberOfDigits") },
      { key: "numberPattern", label: "Number Pattern", kind: "multi", queryKey: "numberPattern", options: fieldOptions(specialNumberFormConfig, "numberPattern") },
      { key: "features", label: "Features", kind: "multi", queryKey: "features", options: featureOptions(specialNumberFormConfig, ["features"]) },
    ],
  },

  [CATEGORY_KEYS.DEALERS]: {
    label: "Showrooms and Dealers",
    singularLabel: "dealer",
    backendParentCategory: "",
    backendCategoryNames: [],
    searchPlaceholder: "Search showrooms, dealers...",
    emptyTitle: "No dealers match this search",
    typeFilterLabel: "Dealer Type",
    cardImageFallbacks: ["/images/dealer.png", "/images/car1.png", "/images/car2.png", "/images/car3.png"],
    typeOptions: [],
    filterGroups: [
      {
        key: "dealerType",
        label: "Dealer Type",
        kind: "multi",
        queryKey: "dealerType",
        options: ["New and Used Cars", "Luxury Cars", "Commercial Vehicles", "Heavy Equipment"],
      },
      {
        key: "location",
        label: "Location",
        kind: "multi",
        queryKey: "location",
        options: ["Riyadh", "Dubai", "Abu Dhabi", "Doha", "Manama", "Kuwait City", "Muscat"],
      },
    ],
  },
};

export const defaultSearchCategory = CATEGORY_KEYS.CARS;

export const resolveSearchCategoryKey = (categoryKey) => {
  const normalizedCategory = normalizeSearchToken(categoryKey);

  return searchCategories[normalizedCategory]
    ? normalizedCategory
    : searchCategoryAliases[normalizedCategory] || null;
};

export const getSearchCategory = (categoryKey) =>
  resolveSearchCategoryKey(categoryKey) || defaultSearchCategory;

export const isAdvertisementSearchSlug = (value = "") =>
  normalizeSearchToken(value) === ADVERTISEMENT_SEARCH_SLUG ||
  normalizeSearchToken(value) === "advertisements";

export const getSearchCategoryPath = (categoryKey, options = {}) => {
  if (categoryKey === CATEGORY_KEYS.DEALERS && options.tab === "advertisements") {
    return `/search/${ADVERTISEMENT_SEARCH_SLUG}`;
  }

  return `/search/${CATEGORY_SEARCH_SLUGS[categoryKey] || CATEGORY_SEARCH_SLUGS[defaultSearchCategory]}`;
};

export const buildCategorySearchHref = (categoryKey, params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (key === "category" || key === "tab") return;

    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const search = query.toString();
  const path = getSearchCategoryPath(categoryKey, {
    tab: params.tab,
  });

  return search ? `${path}?${search}` : path;
};

export const inferSearchCategoryFromText = (value = "") => {
  const normalizedValue = normalizeSearchToken(value);

  if (!normalizedValue) return null;

  const paddedValue = `-${normalizedValue}-`;

  return (
    Object.entries(searchCategoryAliases)
      .sort(([first], [second]) => second.length - first.length)
      .find(([alias]) => paddedValue.includes(`-${alias}-`))?.[1] || null
  );
};

export const getOptionValue = (option) =>
  typeof option === "string" ? option.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : option.value;

export const getOptionLabel = (option) => (typeof option === "string" ? option : option.label);

