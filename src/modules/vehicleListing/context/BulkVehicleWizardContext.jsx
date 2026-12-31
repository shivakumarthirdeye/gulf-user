"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  getListingByIdApi,
  saveListingStepApi,
  saveListingMediaApi,
} from "../api/vehicleListingApi";
import { createBulkDraftListingApi } from "../api/bulkListingApi";
import { useToast } from "@/context/ToastContext";
import {
  getListingWizardFormType,
  getWizardStepSequence,
} from "../config/wizardSteps.config";

const BulkVehicleWizardContext = createContext(null);

// Bulk vehicles skip Step 3 (Plan) entirely — the plan is chosen once
// per bulk session, not per vehicle. Steps go straight from Category
// to Vehicle Info.
const BULK_STEP_SEQUENCE = [1, 2, 4, 5, 6, 7, 8, 9];

const scrollWizardToTop = () => {
  requestAnimationFrame(() => {
    const scrollArea = document.querySelector("[data-wizard-scroll-area]");
    if (scrollArea) {
      scrollArea.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  });
};

export const BulkVehicleWizardProvider = ({ children, singlePage = false }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const subscriptionId = searchParams.get("subscriptionId") || "";
  const listingId = searchParams.get("listingId") || "";
  const requestedStep = Number(searchParams.get("step")) || 1;
  const selectedAddOnPlanIds = searchParams.getAll("addOnPlanIds");

  const [listing, setListing] = useState(null);
  const listingRef = useRef(null);
  const storeListing = (value) => { listingRef.current = value; setListing(value); };
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const draftCreationRef = useRef(null);

  const updateUrl = useCallback(
    (nextListingId, nextStep) => {
      const params = new URLSearchParams();
      params.set("subscriptionId", subscriptionId);
      params.set("listingId", nextListingId);
      params.set("step", String(nextStep));
      selectedAddOnPlanIds.forEach((planId) => params.append("addOnPlanIds", planId));
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [router, selectedAddOnPlanIds, subscriptionId]
  );

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        setIsInitializing(true);
        setInitError("");

        if (!subscriptionId) {
          throw new Error("No bulk plan selected");
        }

        if (singlePage && listingId && listingRef.current?._id === listingId) return;

        if (listingId) {
          const existingListing = await getListingByIdApi(listingId);
          if (isMounted) storeListing(existingListing);
        } else {
          if (!draftCreationRef.current) {
            draftCreationRef.current = createBulkDraftListingApi(subscriptionId);
          }

          const newDraft = await draftCreationRef.current;
          if (isMounted) {
            storeListing(newDraft);
            updateUrl(newDraft._id, 1);
          }
        }
      } catch (error) {
        if (isMounted) {
          const message =
            error.response?.data?.message ||
            error.message ||
            "Unable to load this vehicle listing";
          setInitError(message);
        }
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    };

    initialize();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscriptionId, listingId, singlePage]);

  const listingFormType = getListingWizardFormType(listing);
  const activeStepSequence = getWizardStepSequence(listingFormType).filter((step) =>
    BULK_STEP_SEQUENCE.includes(step)
  );
  const totalSteps = activeStepSequence.length;
  const currentStepIndex = activeStepSequence.indexOf(requestedStep);
  const currentStep =
    currentStepIndex === -1
      ? activeStepSequence.find((step) => step > requestedStep) ||
        activeStepSequence[activeStepSequence.length - 1]
      : requestedStep;
  const currentStepPosition = activeStepSequence.indexOf(currentStep) + 1;

  const goToStepIndex = useCallback(
    (index) => {
      if (!listing?._id) return;
      const clampedIndex = Math.max(0, Math.min(index, activeStepSequence.length - 1));
      updateUrl(listing._id, activeStepSequence[clampedIndex]);
      scrollWizardToTop();
    },
    [activeStepSequence, listing, updateUrl]
  );

  const goNext = useCallback(() => {
    const index = activeStepSequence.indexOf(currentStep);

    if (index === activeStepSequence.length - 1) {
      // Finished the last real step (Pricing) — return to All Listings.
      const params = new URLSearchParams();
      params.set("subscriptionId", subscriptionId);
      selectedAddOnPlanIds.forEach((planId) => params.append("addOnPlanIds", planId));
      router.push(`/bulk-listing/all-listings?${params.toString()}`);
      return;
    }

    goToStepIndex(index + 1);
  }, [activeStepSequence, currentStep, goToStepIndex, router, selectedAddOnPlanIds, subscriptionId]);

  const goPrevious = useCallback(() => {
    const index = activeStepSequence.indexOf(currentStep);
    goToStepIndex(index - 1);
  }, [activeStepSequence, currentStep, goToStepIndex]);

  const saveStep = useCallback(
    async (step, payload, { advance = true } = {}) => {
      if (!listing?._id) throw new Error("Listing not initialized yet");

      setIsSaving(true);

      try {
        const updatedListing = await saveListingStepApi(listingRef.current._id, step, payload);
        storeListing(updatedListing);

        if (advance) goNext();

        return updatedListing;
      } catch (error) {
        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to save. Please check your input and try again.";
        showToast(message, "error");
        throw error;
      } finally {
        setIsSaving(false);
      }
    },
    [listing, goNext, showToast]
  );

  const saveMedia = useCallback(
    async (formData, { advance = true } = {}) => {
      if (!listing?._id) throw new Error("Listing not initialized yet");

      setIsSaving(true);

      try {
        const updatedListing = await saveListingMediaApi(listingRef.current._id, formData);
        storeListing(updatedListing);

        if (advance) goNext();

        return updatedListing;
      } catch (error) {
        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to upload media. Please try again.";
        showToast(message, "error");
        throw error;
      } finally {
        setIsSaving(false);
      }
    },
    [listing, goNext, showToast]
  );

  const saveDraft = useCallback(async () => {
    // Bulk vehicles are already real DRAFT documents from the moment
    // they're created — every step save already persists to the
    // database, so "Save as Draft" here just confirms and returns
    // to All Listings without any extra API call.
    const params = new URLSearchParams();
    params.set("subscriptionId", subscriptionId);
    selectedAddOnPlanIds.forEach((planId) => params.append("addOnPlanIds", planId));
    router.push(`/bulk-listing/all-listings?${params.toString()}`);
  }, [router, selectedAddOnPlanIds, subscriptionId]);

  const value = {
    listing,
    currentStep,
    totalSteps,
    currentStepPosition,
    listingFormType,
    isInitializing,
    initError,
    isSaving,
    goToStep: (step) => goToStepIndex(activeStepSequence.indexOf(step)),
    goNext,
    goPrevious,
    saveStep,
    saveMedia,
    saveDraft,
    subscriptionId,
  };

  return (
    <BulkVehicleWizardContext.Provider value={value}>
      {children}
    </BulkVehicleWizardContext.Provider>
  );
};

export const useBulkVehicleWizard = () => {
  const context = useContext(BulkVehicleWizardContext);

  if (!context) {
    throw new Error("useBulkVehicleWizard must be used within a BulkVehicleWizardProvider");
  }

  return context;
};
