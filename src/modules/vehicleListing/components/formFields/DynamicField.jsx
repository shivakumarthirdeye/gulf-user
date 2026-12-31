"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { ModalSelect } from "./SelectionFlowProvider";
import ColorSwatchField from "./ColorSwatchField";
import PhoneNumberField from "./PhoneNumberField";
import ToggleGroupField from "./ToggleGroupField";
import ToggleSwitch from "../ToggleSwitch";
import {
  getBrandOptionsApi,
  getCatalogModelOptionsApi,
  getFacetOptionOptionsApi,
  getVariantOptionsApi,
} from "@/modules/catalog/api/catalogApi";
import { GULF_COUNTRY_NAMES } from "../../config/gulfLocations.config";

// Model years include next year's vehicles, matching server validation.
const maxModelYear = new Date().getFullYear() + 1;
const yearOptions = Array.from({ length: maxModelYear - 1979 }, (_, i) => maxModelYear - i);
const baseInputClass =
  "h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:h-10";
const OTHER_OPTION_VALUE = "__OTHER__";
const dynamicFacetFields = new Set([
  "bodyType",
  "equipmentType",
  "bikeCategory",
  "bikeType",
]);
const getTextareaLimit = (field) =>
  field.maxLength || (field.name === "description" ? 2000 : undefined);
const getCounterClass = (currentLength, maxLength) => {
  if (!maxLength) return "text-slate-400";
  if (currentLength >= maxLength) return "text-red-600";
  if (currentLength >= maxLength * 0.9) return "text-amber-600";
  return "text-slate-400";
};

const DynamicField = ({ field, value, onChange, error, form, categoryId }) => {
  const { language, st } = useLanguage();
  const errorClass = error
    ? "border-red-400 ring-2 ring-red-400 ring-offset-1"
    : "border-slate-300";
  const isDisabled =
    Boolean(field.disabled) ||
    (field.disabledWhen &&
      form?.[field.disabledWhen.field] === field.disabledWhen.value);

  const [brandOptions, setBrandOptions] = useState([]);
  const [modelOptions, setModelOptions] = useState([]);
  const [variantOptions, setVariantOptions] = useState([]);
  const [facetOptions, setFacetOptions] = useState([]);

  const shouldLoadFacetOptions =
    field.type === "select" && dynamicFacetFields.has(field.name);

  useEffect(() => {
    if (field.type !== "brandSelect" || !categoryId) return;
    let isMounted = true;
    getBrandOptionsApi({ category: categoryId, status: "ACTIVE" })
      .then((data) => { if (isMounted) setBrandOptions(data || []); })
      .catch(() => { if (isMounted) setBrandOptions([]); });
    return () => { isMounted = false; };
  }, [field.type, categoryId, language]);

  useEffect(() => {
    if (
      field.type !== "modelSelect" ||
      !categoryId ||
      !form?.brand ||
      form?.brand === OTHER_OPTION_VALUE
    ) {
      return;
    }

    let isMounted = true;

    getCatalogModelOptionsApi({
      category: categoryId,
      brand: form.brand,
      status: "ACTIVE",
    })
      .then((data) => {
        if (isMounted) setModelOptions(data || []);
      })
      .catch(() => {
        if (isMounted) setModelOptions([]);
      });

    return () => {
      isMounted = false;
    };
  }, [field.type, categoryId, form?.brand, language]);

  useEffect(() => {
    if (
      field.type !== "variantSelect" ||
      !categoryId ||
      !form?.brand ||
      !form?.catalogModel ||
      form?.brand === OTHER_OPTION_VALUE ||
      form?.catalogModel === OTHER_OPTION_VALUE
    ) {
      return;
    }

    let isMounted = true;

    getVariantOptionsApi({
      category: categoryId,
      brand: form.brand,
      catalogModel: form.catalogModel,
      status: "ACTIVE",
    })
      .then((data) => {
        if (isMounted) {
          // Keep the selected value stable when only the display language changes.
          setVariantOptions((previous) => (data || []).map((variant) => ({
            ...variant,
            submissionName: previous.find((option) => option._id === variant._id)?.submissionName || variant.name,
          })));
        }
      })
      .catch(() => {
        if (isMounted) setVariantOptions([]);
      });

    return () => {
      isMounted = false;
    };
  }, [field.type, categoryId, form?.brand, form?.catalogModel, language]);

  useEffect(() => {
    if (!shouldLoadFacetOptions || !categoryId) {
      return;
    }

    let isMounted = true;

    getFacetOptionOptionsApi({
      category: categoryId,
      facetKey: "type",
      status: "ACTIVE",
    })
      .then((data) => {
        if (isMounted) {
          setFacetOptions(data || []);
        }
      })
      .catch(() => {
        if (isMounted) setFacetOptions([]);
      });

    return () => {
      isMounted = false;
    };
  }, [shouldLoadFacetOptions, categoryId, language]);

  const visibleModelOptions =
    field.type === "modelSelect" && categoryId && form?.brand ? modelOptions : [];
  const visibleVariantOptions =
    field.type === "variantSelect" && categoryId && form?.brand && form?.catalogModel
      ? variantOptions
      : [];

  switch (field.type) {
    case "text":
    case "number":
      return (
        <input
          type={field.type}
          dir={field.type === "number" ? "ltr" : "auto"}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={st(field.placeholder)}
          readOnly={field.readOnly}
          disabled={isDisabled}
          className={`${baseInputClass} ${errorClass} ${field.readOnly || isDisabled ? "cursor-not-allowed bg-slate-100 text-slate-600" : ""}`}
        />
      );

    case "vin":
      return (
        <input
          type="text"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          maxLength={17}
          placeholder={st("Enter 17-character VIN")}
          dir="ltr"
          readOnly={field.readOnly}
          className={`${baseInputClass} ${errorClass} font-mono uppercase ${field.readOnly ? "cursor-not-allowed bg-slate-100 text-slate-600" : ""}`}
        />
      );

    case "date":
      return (
        <input
          type="date"
          dir="ltr"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          min={new Date().toISOString().split("T")[0]}
          className={`${baseInputClass} ${errorClass}`}
        />
      );

    case "textarea":
      {
        const maxLength = getTextareaLimit(field);
        const currentLength = String(value ?? "").length;

      return (
        <div>
          <textarea
            value={value ?? ""}
            onChange={(e) =>
              onChange(maxLength ? e.target.value.slice(0, maxLength) : e.target.value)
            }
            maxLength={maxLength}
            placeholder={st(field.placeholder)}
            // rows={10}
            className={`${baseInputClass} ${errorClass} h-auto min-h-[120px] resize-y py-2.5`}
          />
          {maxLength ? (
            <div className={`mt-1 text-right text-xs font-medium ${getCounterClass(currentLength, maxLength)}`}>
              {st(`${currentLength}/${maxLength} characters`)}
            </div>
          ) : null}
        </div>
      );
      }

    case "url":
      return (
        <input
          type="url"
          dir="ltr"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || "https://maps.google.com/..."}
          className={`${baseInputClass} ${errorClass}`}
        />
      );

    case "email":
      return (
        <input
          type="email"
          dir="ltr"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || "email@example.com"}
          readOnly={field.readOnly}
          className={`${baseInputClass} ${errorClass} ${field.readOnly ? "cursor-not-allowed bg-slate-100 text-slate-600" : ""}`}
        />
      );

    case "phone":
      {
        const isSyncedWhatsapp = field.name === "whatsappNumber" && Boolean(form?.whatsappAvailable);

      return (
        <PhoneNumberField
          value={value}
          onChange={onChange}
          error={error}
          placeholder={st(field.placeholder)}
          disabled={isSyncedWhatsapp}
          helperText={isSyncedWhatsapp ? "Using the same mobile number for WhatsApp." : field.description}
        />
      );
      }

    case "select":
      {
        const selectOptions =
          shouldLoadFacetOptions && categoryId
            ? facetOptions
            : field.options || [];
        const mergedOptions = [...selectOptions];
        (field.extraOptions || []).forEach((extraOption) => {
          const extraValue =
            typeof extraOption === "object" && extraOption !== null
              ? extraOption.value
              : extraOption;
          const hasOption = mergedOptions.some((option) => {
            const optionValue =
              typeof option === "object" && option !== null ? option.value : option;
            return String(optionValue).toLowerCase() === String(extraValue).toLowerCase();
          });
          if (!hasOption) mergedOptions.push(extraOption);
        });

        return (
          <ModalSelect label={st(field.label)}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            className={`${baseInputClass} ${errorClass}`}
          >
            <option value="">
              {st(field.placeholder || `Select ${field.label || ""}`)}
            </option>
            {mergedOptions.map((option, idx) => {
              const isObject = typeof option === "object" && option !== null;
              const optVal = isObject ? option.value : option;
              const optLabel = isObject ? option.label : option;
              const uniqueKey = isObject
                ? option.value || option.label || idx
                : `${option}-${idx}`;

              return (
                <option key={uniqueKey} value={optVal}>
                  {st(optLabel)}
                </option>
              );
            })}
          </ModalSelect>
        );
      }

    case "yearSelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={`${baseInputClass} ${errorClass}`}
        >
          <option value="">{st("Select year")}</option>
          {yearOptions.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </ModalSelect>
      );

    case "countrySelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={`${baseInputClass} ${errorClass}`}
        >
          <option value="">{st("Select country")}</option>
          {GULF_COUNTRY_NAMES.map((country) => (
            <option key={country} value={country}>
              {st(country)}
            </option>
          ))}
        </ModalSelect>
      );

    case "brandSelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={!categoryId}
          className={`${baseInputClass} ${errorClass} disabled:bg-slate-100`}
        >
          <option value="">{st("Select brand")}</option>
          {brandOptions.map((brand) => (
            <option key={brand._id} value={brand._id} data-logo={brand.brandLogo?.url || ""}>
              {brand.name}
            </option>
          ))}
          <option value={OTHER_OPTION_VALUE}>{st("Other")}</option>
        </ModalSelect>
      );

    case "modelSelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={!form?.brand}
          className={`${baseInputClass} ${errorClass} disabled:bg-slate-100`}
        >
          <option value="">{st("Select model")}</option>
          {visibleModelOptions.map((model) => (
            <option key={model._id} value={model._id}>
              {model.name}
            </option>
          ))}
          <option value={OTHER_OPTION_VALUE}>{st("Other")}</option>
        </ModalSelect>
      );

    case "yesNoSelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={`${baseInputClass} ${errorClass}`}
        >
          <option value="">{st("Select")}</option>
          <option value="true">{st("Yes")}</option>
          <option value="false">{st("No")}</option>
        </ModalSelect>
      );

    case "toggle2":
    case "toggle3":
      return (
        <ToggleGroupField
          value={value}
          onChange={onChange}
          options={field.options}
          error={error}
          showDivider={field.name === "steeringSide"}
        />
      );

    case "colorSwatch":
      return (
        <ColorSwatchField
          value={value}
          onChange={onChange}
          swatches={field.swatches}
          error={error}
        />
      );

    case "toggleSwitch":
  return (
    <ToggleSwitch
      checked={Boolean(value)}
      onChange={onChange}
      label={field.label}
      description={field.description}
    />
  );

    case "variantSelect":
      return (
        <ModalSelect label={st(field.label)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={!form?.catalogModel}
          className={`${baseInputClass} ${errorClass} disabled:bg-slate-100`}
        >
          <option value="">{st("Select variant")}</option>
          {visibleVariantOptions.map((variant) => (
            <option key={variant._id} value={variant.submissionName || variant.name}>
              {variant.name}
            </option>
          ))}
          <option value={OTHER_OPTION_VALUE}>{st("Other")}</option>
        </ModalSelect>
      );

    default:
      return null;
  }
};

export default DynamicField;
