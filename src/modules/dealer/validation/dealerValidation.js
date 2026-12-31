// src/modules/dealer/validation/dealerValidation.js

import { validateLocationStep } from "../components/steps/LocationStep";

const TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const validateStep = (step, draft) => {
  const errors = {};

  // Step 1 — Plan
  // PlanStep reads error={errors.plan}.
  if (step === 1) {
    if (!draft.selectedPlan?.plan) {
      errors.plan = "Please select a plan to continue";
    }
  }

  // Step 2 — Business Info
  if (step === 2) {
    if (!draft.business?.name || draft.business.name.trim() === "") {
      // NOTE: BusinessInfoStep reads error={errors.name} — must be "name", not "businessName"
      errors.name = "Business name is required";
    }

    // NOTE: BusinessInfoStep marks Category as required (red asterisk,
    // error={errors.category}) but this check was missing, so an unselected
    // category silently passed validation and showed up blank on Review.
    if (!draft.business?.category || draft.business.category.trim() === "") {
      errors.category = "Business category is required";
    }

    if (
      !draft.business?.description ||
      draft.business.description.trim() === ""
    ) {
      errors.description = "Description required";
    }

    if (!draft.business?.email || draft.business.email.trim() === "") {
      errors.email = "Email required";
    }

    if (!draft.business?.establishedYear) {
      errors.establishedYear = "Established year is required";
    }

    if (!draft.business?.phone || draft.business.phone.trim() === "") {
      errors.phone = "Phone required";
    }

    if (draft.business?.tradeLicenseUploadPending) {
      errors.tradeLicenseUrl = "Please wait for the Trade License Certificate upload to finish";
    }
  }

  // Step 3 — Branding
  // BrandingStep reads error={errors.logoName} / error={errors.coverName}.
  if (step === 3) {
    if (!draft.branding?.logoUrl) {
      errors.logoName = "Company logo is required";
    }

    if (!draft.branding?.coverUrl) {
      errors.coverName = "Cover banner is required";
    }
  }

  // Step 4 — Location
  // LocationStep.jsx already exports its own validateLocationStep(location) —
  // reuse it instead of duplicating the address/country/state/city checks.
  if (step === 4) {
    Object.assign(errors, validateLocationStep(draft.location || {}));
  }

  // Step 5 — Business Hours
  if (step === 5) {
    const openDays = Array.isArray(draft.hours)
      ? draft.hours.filter((item) => item?.open && !item?.open24Hours)
      : [];

    const hasInvalidHours = openDays.some(
      (item) =>
        !TIME_24H_PATTERN.test(item.opens || "") ||
        !TIME_24H_PATTERN.test(item.closes || "")
    );

    if (hasInvalidHours) {
      errors.hours =
        "Enter valid opening and closing times for open days, or choose Open 24 Hours.";
    }
  }

  // Step 8 — Payment
  // PaymentStep reads error={errors.payment}.
  if (step === 8) {
    if (!draft.payment?.paymentMethod) {
      errors.payment = "Please select a payment method to continue";
    } else if (!["card", "wallet"].includes(draft.payment.paymentMethod)) {
      errors.payment = "Please select an available payment method";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const REQUIRED_NAVIGATION_STEPS = [1, 2, 3, 4, 5, 8];

export const validateRequiredStepsThrough = (currentStep, draft) => {
  for (const step of REQUIRED_NAVIGATION_STEPS) {
    if (step > currentStep) break;

    const result = validateStep(step, draft);

    if (!result.isValid) {
      return {
        ...result,
        invalidStep: step,
      };
    }
  }

  return {
    isValid: true,
    errors: {},
    invalidStep: null,
  };
};
