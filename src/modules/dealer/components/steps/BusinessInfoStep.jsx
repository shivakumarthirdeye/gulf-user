"use client";

// src/modules/dealer/components/steps/BusinessInfoStep.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Upload,
  FileCheck2,
  Mail,
  Phone,
  MessageCircle,
  Globe,
  AtSign,
  Hash,
  Link2,
  Search,
  X,
} from "lucide-react";
// NOTE: lucide-react 1.0 removed all brand/logo icons (Instagram, Twitter,
// Facebook, GitHub, etc.) - see https://lucide.dev/guide/react/migration.
// Using generic icons here instead. If you want the actual brand marks,
// install @icons-pack/react-simple-icons and use SiInstagram / SiX /
// SiFacebook instead.
import {
  Field,
  Input,
  PhoneInput,
  Textarea,
  Select,
  StepHeading,
} from "../shared/FormFields";
import { dealerApi } from "../../api/dealerApi";
import {
  getBrandOptionsApi,
  getCategoryOptionsApi,
  getDealerProfileMasterOptionsApi,
} from "@/modules/catalog/api/catalogApi";
import { getServiceCountryCode } from "@/constants/serviceLocations";
import { useLocation } from "@/context/LocationContext";
import { getSelectedPlanFeatures } from "../../utils/dealerPlanFeatures";

const FALLBACK_BUSINESS_CATEGORY_OPTIONS = [
  { label: "Showroom", value: "Showroom" },
  { label: "Dealership", value: "Dealership" },
  { label: "Rental Company", value: "Rental Company" },
  { label: "Garage", value: "Garage" },
  { label: "Accessory Dealer", value: "Accessory Dealer" },
  { label: "Spare Parts Dealer", value: "Spare Parts Dealer" },
  { label: "Service Provider", value: "Service Provider" },
  { label: "Commercial Vehicle Dealer", value: "Commercial Vehicle Dealer" },
  { label: "Heavy Equipment Dealer", value: "Heavy Equipment Dealer" },
  { label: "Insurance", value: "Insurance" },
];

const FALLBACK_VEHICLE_CATEGORY_OPTIONS = [
  { _id: "fallback-cars", name: "Cars" },
  { _id: "fallback-motorcycles", name: "Motorcycles" },
  { _id: "fallback-commercial-vehicles", name: "Commercial Vehicles" },
  { _id: "fallback-heavy-equipment", name: "Heavy Equipment" },
  { _id: "fallback-buggies", name: "Buggies" },
  { _id: "fallback-caravans", name: "Caravans" },
  { _id: "fallback-special-numbers", name: "Special Numbers" },
];

const TRADE_LICENSE_MAX_BYTES = 5 * 1024 * 1024;
const TRADE_LICENSE_ACCEPTED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
];
const TRADE_LICENSE_ACCEPTED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg"];
const TRADE_LICENSE_HELP_TEXT = "Accepted formats: PDF, JPG, JPEG, PNG. Max size: 5 MB.";
const CURRENT_YEAR = new Date().getFullYear();
const ESTABLISHED_YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - 1900 + 1 },
  (_, index) => CURRENT_YEAR - index
);

const isAcceptedTradeLicenseFile = (file) => {
  const extension = file.name?.split(".").pop()?.toLowerCase();

  return (
    TRADE_LICENSE_ACCEPTED_TYPES.includes(file.type) ||
    TRADE_LICENSE_ACCEPTED_EXTENSIONS.includes(extension)
  );
};

const normalizeOption = (option) => {
  if (typeof option === "string") {
    return { label: option, value: option };
  }

  const label = option?.label || option?.name || "";

  return {
    ...option,
    label,
    value: label,
  };
};

const normalizeVehicleCategoryName = (name = "") => {
  const normalized = String(name).trim().toLowerCase();

  if (normalized === "special number") return "Special Numbers";
  if (normalized === "caravan" || normalized === "carvaan" || normalized === "carvan") {
    return "Caravans";
  }

  return name;
};

const normalizeVehicleCategoryOption = (option) => {
  if (typeof option === "string") {
    return { name: normalizeVehicleCategoryName(option) };
  }

  return {
    ...option,
    name: normalizeVehicleCategoryName(option?.name || option?.label || ""),
  };
};

function CheckboxGroup({ value = [], onChange, options }) {
  const selected = Array.isArray(value) ? value : [];

  const toggle = (option) => {
    const optionValue = option?.name || option?.label || option;

    onChange(
      selected.includes(optionValue)
        ? selected.filter((item) => item !== optionValue)
        : [...selected, optionValue]
    );
  };

  return (
    <div className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
      {options.map((option) => (
        <label
          key={option?._id || option?.name || option}
          className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
        >
          <input
            type="checkbox"
            checked={selected.includes(option?.name || option?.label || option)}
            onChange={() => toggle(option)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>{option?.name || option?.label || option}</span>
        </label>
      ))}
    </div>
  );
}

function SearchableMultiSelect({ value = [], onChange, options = [], disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  const selected = Array.isArray(value) ? value : [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalizedOptions = useMemo(
    () => options.map(normalizeOption).filter((option) => option.label),
    [options],
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return normalizedOptions;
    }

    return normalizedOptions.filter((option) =>
      option.label.toLowerCase().includes(query),
    );
  }, [normalizedOptions, search]);

  const toggle = (option) => {
    const optionValue = option.label;

    onChange(
      selected.includes(optionValue)
        ? selected.filter((item) => item !== optionValue)
        : [...selected, optionValue],
    );
  };

  const remove = (optionValue) => {
    onChange(selected.filter((item) => item !== optionValue));
  };

  return (
    <div className="relative" ref={ref}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) setIsOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsOpen((current) => !current);
          }
        }}
        className={`flex min-h-[46px] w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
          disabled ? "cursor-not-allowed bg-slate-100 text-slate-400" : ""
        }`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {selected.length ? (
            selected.map((item) => (
              <span
                key={item}
                className="inline-flex max-w-full items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700"
              >
                <span className="truncate">{item}</span>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    remove(item);
                  }}
                  className="shrink-0 rounded text-blue-500 hover:text-blue-700"
                  aria-label={`Remove ${item}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))
          ) : (
            <span className="text-slate-400">Select brands</span>
          )}
        </div>
        <ChevronDown size={16} className="shrink-0 text-slate-400" />
      </div>

      {isOpen && !disabled ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="relative border-b border-slate-100 p-2">
            <Search
              size={15}
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search brands"
              className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.map((option) => {
              const isSelected = selected.includes(option.label);

              return (
                <button
                  key={option._id || option.id || option.label}
                  type="button"
                  onClick={() => toggle(option)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      isSelected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected ? <Check size={12} /> : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                </button>
              );
            })}

            {!filteredOptions.length ? (
              <p className="px-3 py-4 text-center text-sm text-slate-400">
                No brands found
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Pull a readable filename back out of an S3 URL like
// ".../dealer-documents/1787045936054-<uuid>.png" when we don't have the
// original filename on hand (e.g. after a reload, since tradeLicenceName is
// a client-only field that isn't persisted by the server).
function filenameFromUrl(url) {
  if (!url) return "";

  try {
    const path = decodeURIComponent(new URL(url).pathname);
    return path.split("/").pop() || "Document uploaded";
  } catch {
    return "Document uploaded";
  }
}

export default function BusinessInfoStep({ draft, updateDraft, errors, plans = [] }) {
  const business = draft.business;
  const { selectedCountry } = useLocation();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [businessCategoryOptions, setBusinessCategoryOptions] = useState(
    FALLBACK_BUSINESS_CATEGORY_OPTIONS,
  );
  const [vehicleCategoryOptions, setVehicleCategoryOptions] = useState(
    FALLBACK_VEHICLE_CATEGORY_OPTIONS,
  );
  const [brandOptions, setBrandOptions] = useState([]);
  const [isBrandLoading, setIsBrandLoading] = useState(false);

  const update = (key, value) => {
    updateDraft({ business: { ...business, [key]: value } });
  };

  const selectedPlanFeatures = getSelectedPlanFeatures(draft, plans);
  const canUseWebsiteLink = selectedPlanFeatures.websiteLink;
  const canUseSocialMediaLinks = selectedPlanFeatures.socialMediaLinks;

  const selectedCountryDialCode = getServiceCountryCode(selectedCountry?.iso2);
  const phoneDialCode = business.phoneCode || selectedCountryDialCode || "+973";
  const whatsappDialCode = business.whatsappCode || selectedCountryDialCode || phoneDialCode;

  useEffect(() => {
    if (!selectedCountryDialCode) return;

    const patch = {};
    if (!business.phoneCode) patch.phoneCode = selectedCountryDialCode;
    if (!business.whatsappCode) patch.whatsappCode = selectedCountryDialCode;

    if (Object.keys(patch).length) {
      updateDraft({ business: patch });
    }
  }, [selectedCountryDialCode, business.phoneCode, business.whatsappCode, updateDraft]);

  useEffect(() => {
    const patch = {};

    if (!canUseWebsiteLink && business.website) {
      patch.website = "";
    }

    if (!canUseSocialMediaLinks) {
      if (business.instagram) patch.instagram = "";
      if (business.twitter) patch.twitter = "";
      if (business.facebook) patch.facebook = "";
    }

    if (Object.keys(patch).length) {
      updateDraft({ business: patch });
    }
  }, [
    canUseWebsiteLink,
    canUseSocialMediaLinks,
    business.website,
    business.instagram,
    business.twitter,
    business.facebook,
    updateDraft,
  ]);

  useEffect(() => {
    let isActive = true;

    const loadMasterOptions = async () => {
      try {
        const [businessCategories, vehicleCategories, equipmentCategories] =
          await Promise.all([
            getDealerProfileMasterOptionsApi({ key: "businessCategory" }),
            getCategoryOptionsApi({ status: "ACTIVE", parentCategory: "VEHICLE" }),
            getCategoryOptionsApi({ status: "ACTIVE", parentCategory: "EQUIPMENT" }),
          ]);

        if (!isActive) return;

        if (businessCategories?.length) {
          setBusinessCategoryOptions(businessCategories.map(normalizeOption));
        }

        const nextCategories = [
          ...(vehicleCategories || []),
          ...(equipmentCategories || []),
        ].map(normalizeVehicleCategoryOption);

        if (nextCategories.length) {
          setVehicleCategoryOptions(nextCategories);
        }
      } catch (error) {
        console.error("[BusinessInfoStep: loadMasterOptions]", error);
      }
    };

    loadMasterOptions();

    return () => {
      isActive = false;
    };
  }, []);

  const selectedCategoryIds = useMemo(() => {
    const selectedNames = new Set(business.vehicleCategories || []);

    return vehicleCategoryOptions
      .filter((category) => selectedNames.has(category.name || category.label))
      .map((category) => category._id)
      .filter((categoryId) => categoryId && !String(categoryId).startsWith("fallback-"));
  }, [business.vehicleCategories, vehicleCategoryOptions]);

  useEffect(() => {
    let isActive = true;

    const loadBrands = async () => {
      if (!selectedCategoryIds.length) {
        setBrandOptions([]);
        if (!(business.vehicleCategories || []).length) {
          update("vehicleBrands", []);
        }
        return;
      }

      try {
        setIsBrandLoading(true);

        const brandGroups = await Promise.all(
          selectedCategoryIds.map((categoryId) =>
            getBrandOptionsApi({ category: categoryId, status: "ACTIVE" }),
          ),
        );

        if (!isActive) return;

        const byId = new Map();

        brandGroups.flat().forEach((brand) => {
          const key = brand?._id || brand?.id || brand?.name;
          if (key && !byId.has(key)) {
            byId.set(key, brand);
          }
        });

        const nextBrandOptions = Array.from(byId.values());
        const allowedNames = new Set(nextBrandOptions.map((brand) => brand.name || brand.label));

        setBrandOptions(nextBrandOptions);

        const currentBrands = business.vehicleBrands || [];
        const nextSelectedBrands = currentBrands.filter((brandName) =>
          allowedNames.has(brandName),
        );

        if (nextSelectedBrands.length !== currentBrands.length) {
          update("vehicleBrands", nextSelectedBrands);
        }
      } catch (error) {
        if (isActive) {
          console.error("[BusinessInfoStep: loadBrands]", error);
          setBrandOptions([]);
        }
      } finally {
        if (isActive) setIsBrandLoading(false);
      }
    };

    loadBrands();

    return () => {
      isActive = false;
    };
  }, [selectedCategoryIds.join("|"), (business.vehicleCategories || []).join("|")]);

  // Fallback chain for what to show in the upload box:
  // 1. tradeLicenceName — set locally during this session's upload
  // 2. business.tradeLicenseUrl — persisted on the draft from a previous
  //    save (this is what survives a reload/re-login)
  // 3. documents[] — same certificate, found via type/name match, in case
  //    business.tradeLicenseUrl itself is missing but the document isn't
  const tradeLicenseDoc = draft.documents?.find(
    (doc) =>
      doc?.type === "TRADE_LICENSE_CERTIFICATE" ||
      doc?.name === "Trade License Certificate" ||
      doc?.name === "Trade Licence Certificate"
  );

  const persistedTradeLicenseUrl =
    business.tradeLicenseUrl || tradeLicenseDoc?.url || "";

  const tradeLicenseDisplayName =
    business.tradeLicenceName ||
    (persistedTradeLicenseUrl ? filenameFromUrl(persistedTradeLicenseUrl) : "");

  const hasSavedTradeLicense = Boolean(persistedTradeLicenseUrl);

  const handleTradeLicenseUpload = async (file) => {
    if (!file) return;

    if (!isAcceptedTradeLicenseFile(file)) {
      setUploadError("Only PDF, JPG, JPEG and PNG files are allowed");
      return;
    }

    if (file.size > TRADE_LICENSE_MAX_BYTES) {
      setUploadError("Trade License Certificate cannot exceed 5 MB");
      return;
    }

    setUploadError("");
    updateDraft({
      business: {
        tradeLicenceName: file.name,
        tradeLicenseUploadPending: true,
      },
    });
    setUploading(true);

    try {
      const uploadResult = await dealerApi.uploadDocument(file, "Trade License Certificate");
      const documents = uploadResult.documents || [];
      const uploadedDoc =
        uploadResult.tradeLicenseDocument ||
        [...documents]
          .reverse()
          .find(
            (doc) =>
              doc?.type === "TRADE_LICENSE_CERTIFICATE" ||
              doc?.name === "Trade License Certificate" ||
              doc?.name === "Trade Licence Certificate"
          );
      const tradeLicenseUrl = uploadResult.tradeLicenseUrl || uploadedDoc?.url || "";

      if (!tradeLicenseUrl) {
        throw new Error("Trade License Certificate upload did not return a file URL");
      }

      updateDraft({
        documents,
        business: {
          tradeLicenceName: file.name,
          tradeLicenseUrl,
          tradeLicenseUploadPending: false,
        },
      });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to upload Trade License Certificate";

      setUploadError(message);
      updateDraft({
        business: {
          tradeLicenceName: "",
          tradeLicenseUrl: persistedTradeLicenseUrl,
          tradeLicenseUploadPending: false,
        },
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6">
        <StepHeading
          title="Business Information"
          description="Tell buyers who you are. This information appears on your public dealer page."
        />

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Business Name" required error={errors.name}>
            <Input
              value={business.name || ""}
              onChange={(value) => update("name", value)}
              placeholder="e.g. Al-Rashid Motors"
            />
          </Field>

          <Field label="Business Category" required error={errors.category}>
            <Select value={business.category || ""} onChange={(value) => update("category", value)}>
              <option value="">Select Category</option>
              {businessCategoryOptions.map((option) => (
                <option key={option.value} value={option.label}>{option.label}</option>
              ))}
            </Select>
          </Field>

          <div className="md:col-span-2">
            <Field label="Vehicle Category">
              <CheckboxGroup
                value={business.vehicleCategories}
                onChange={(value) =>
                  updateDraft({
                    business: {
                      ...business,
                      vehicleCategories: value,
                      vehicleBrands: [],
                      vehicleBrandsText: "",
                    },
                  })
                }
                options={vehicleCategoryOptions}
              />
            </Field>
          </div>

          {/* <div className="md:col-span-2">
            <Field label="Vehicle Brands">
              <SearchableMultiSelect
                value={business.vehicleBrands || []}
                onChange={(value) =>
                  updateDraft({
                    business: {
                      ...business,
                      vehicleBrands: value,
                      vehicleBrandsText: value.join(", "),
                    },
                  })
                }
                options={brandOptions}
                disabled={!selectedCategoryIds.length || isBrandLoading}
              />
              {isBrandLoading ? (
                <span className="mt-1 block text-xs text-slate-400">
                  Loading brands...
                </span>
              ) : null}
              {!selectedCategoryIds.length ? (
                <span className="mt-1 block text-xs text-slate-400">
                  Select vehicle category first
                </span>
              ) : null}
            </Field>
          </div> */}

          <div className="md:col-span-2">
            <Field label="Business Description" required error={errors.description}>
              <Textarea
                value={business.description || ""}
                onChange={(value) => update("description", value)}
                placeholder="Describe your business, services, experience and what you offer customers."
                maxLength={500}
              />
            </Field>
          </div>

          <Field label="Established Year" required error={errors.establishedYear}>
            <Select
              value={business.establishedYear || ""}
              onChange={(value) => update("establishedYear", value)}
            >
              <option value="">Select Year</option>
              {ESTABLISHED_YEAR_OPTIONS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="mt-8">
          <h3 className="mb-4 text-sm font-semibold text-slate-800">
            Contact Details
          </h3>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Business Email" required error={errors.email}>
              <Input
                type="email"
                icon={Mail}
                iconColor="text-blue-500"
                value={business.email || ""}
                onChange={(value) => update("email", value)}
                placeholder="contact@yourdealer.com"
              />
            </Field>

            <Field label="Phone Number" required error={errors.phone}>
              <PhoneInput
                icon={Phone}
                iconColor="text-slate-800"
                value={business.phone || ""}
                onChange={(value) => update("phone", value)}
                dialCode={phoneDialCode}
                onDialCodeChange={(dial) => update("phoneCode", dial)}
                placeholder="1234 5678"
              />
            </Field>

            <Field label="Additional Phone Number">
              <PhoneInput
                icon={Phone}
                iconColor="text-slate-300"
                value={business.phone2 || ""}
                onChange={(value) => update("phone2", value)}
                dialCode={phoneDialCode}
                placeholder="1234 5678"
              />
            </Field>
            <Field label="Additional Phone Number (2)">
              <PhoneInput
                icon={Phone}
                iconColor="text-slate-300"
                value={business.phone3 || ""}
                onChange={(value) => update("phone3", value)}
                dialCode={phoneDialCode}
                placeholder="1234 5678"
              />
            </Field>

            

            <Field label="WhatsApp Number">
              <PhoneInput
                icon={MessageCircle}
                iconColor="text-slate-300"
                value={business.whatsapp || ""}
                onChange={(value) => update("whatsapp", value)}
                dialCode={whatsappDialCode}
                onDialCodeChange={(dial) => update("whatsappCode", dial)}
                placeholder="1234 5678"
              />
            </Field>

            {canUseWebsiteLink ? (
              <Field label="Website">
                <Input
                  icon={Globe}
                  iconColor="text-sky-400"
                  value={business.website || ""}
                  onChange={(value) => update("website", value)}
                  placeholder="https://yourdealer.com"
                />
              </Field>
            ) : null}
          </div>
        </div>

        {canUseSocialMediaLinks ? (
          <div className="mt-8">
            <h3 className="mb-4 text-sm font-semibold text-slate-800">
              Social Media
            </h3>

            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Instagram">
                <Input
                  icon={AtSign}
                  value={business.instagram || ""}
                  onChange={(value) => update("instagram", value)}
                  placeholder="@yourdealer"
                />
              </Field>

              <Field label="X / Twitter">
                <Input
                  icon={Hash}
                  value={business.twitter || ""}
                  onChange={(value) => update("twitter", value)}
                  placeholder="@yourdealer"
                />
              </Field>

              <Field label="Facebook">
                <Input
                  icon={Link2}
                  value={business.facebook || ""}
                  onChange={(value) => update("facebook", value)}
                  placeholder="facebook.com/yourdealer"
                />
              </Field>
            </div>
          </div>
        ) : null}

        <div className="mt-8">
          <h3 className="mb-4 text-sm font-semibold text-slate-800">
            Upload Documents
          </h3>

          <Field
            label="Trade License Certificate"
            error={uploadError || errors.tradeLicenseUrl}
          >
            <label
              className={`flex cursor-pointer items-center justify-between rounded-xl border border-dashed px-4 py-4 text-sm ${
                hasSavedTradeLicense
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              <span className="flex items-center gap-2">
                {hasSavedTradeLicense && !uploading && (
                  <FileCheck2 size={16} className="shrink-0" />
                )}
                {uploading
                  ? "Uploading..."
                  : tradeLicenseDisplayName || "Upload document here"}
              </span>
              <Upload size={18} />
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  handleTradeLicenseUpload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <p className="mt-1 text-xs text-slate-400">{TRADE_LICENSE_HELP_TEXT}</p>
            {hasSavedTradeLicense && (
              <a
                href={persistedTradeLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-xs font-medium text-blue-600 hover:underline"
              >
                View uploaded document
              </a>
            )}
          </Field>
        </div>
    </div>
  );
}
