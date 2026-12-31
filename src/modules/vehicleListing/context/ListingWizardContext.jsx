"use client";
import { useRef } from "react";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  createDraftListingApi,
  getListingByIdApi,
  saveListingStepApi,
  saveListingMediaApi,
  saveAsDraftApi,
  submitListingApi,
} from "../api/vehicleListingApi";
import { useToast } from "@/context/ToastContext";
import {
  getListingWizardFormType,
  getStepPosition,
  getWizardStepSequence,
} from "../config/wizardSteps.config";

const ListingWizardContext = createContext(null);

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

export const ListingWizardProvider = ({ children, singlePage = false }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const listingId = searchParams.get("listingId");
  const stepFromUrl = Number(searchParams.get("step")) || 1;
  const preselectedPlanId = searchParams.get("planId") || "";
  const preselectedPlanCategory = searchParams.get("planCategory") || "";

  const [listing, setListing] = useState(null);
  const listingRef = useRef(null);
  const storeListing = (value) => { listingRef.current = value; setListing(value); };
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState("");
  const draftCreationPromiseRef = useRef(null);
  const [isSaving, setIsSaving] = useState(false);
  const listingFormType = getListingWizardFormType(listing);
  const activeStepSequence = getWizardStepSequence(listingFormType);
  const totalSteps = activeStepSequence.length;
  const currentStepIndex = activeStepSequence.indexOf(stepFromUrl);
  const currentStep =
    currentStepIndex === -1
      ? activeStepSequence.find((step) => step > stepFromUrl) ||
        activeStepSequence[activeStepSequence.length - 1]
      : stepFromUrl;
  const currentStepPosition = getStepPosition(currentStep, listingFormType);

  const updateUrl = useCallback(
    (nextListingId, nextStep) => {
      const params = new URLSearchParams();
      params.set("listingId", nextListingId);
      params.set("step", String(nextStep));
      if (preselectedPlanId) {
        params.set("planId", preselectedPlanId);
      }
      if (preselectedPlanCategory) {
        params.set("planCategory", preselectedPlanCategory);
      }
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [preselectedPlanCategory, preselectedPlanId, router]
  );

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        setIsInitializing(true);
        setInitError("");

        if (singlePage && listingId && listingRef.current?._id === listingId) return;

        if (listingId) {
          const existingListing = await getListingByIdApi(listingId);

          if (isMounted) {
            storeListing(existingListing);
          }
        } else if (isMounted) {
          listingRef.current = null;
          draftCreationPromiseRef.current = null;
          setListing(null);
        }
      } catch (error) {
        if (isMounted) {
          const message =
            error.response?.data?.message ||
            error.message ||
            "Unable to load your listing. Please try again.";
          setInitError(message);
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    initialize();

    return () => {
      isMounted = false;
    };
  }, [listingId, singlePage]);

  const ensureDraftListing = useCallback(async () => {
    if (listingRef.current?._id) {
      return listingRef.current;
    }

    if (!draftCreationPromiseRef.current) {
      draftCreationPromiseRef.current = createDraftListingApi();
    }

    try {
      const newDraft = await draftCreationPromiseRef.current;
      storeListing(newDraft);
      return newDraft;
    } catch (error) {
      draftCreationPromiseRef.current = null;
      throw error;
    }
  }, []);

  const goToStep = useCallback(
    (step) => {
      if (!listing?._id) return;
      updateUrl(listing._id, step);
      scrollWizardToTop();
    },
    [listing, updateUrl]
  );

  const resolveNextStep = useCallback(
    (fromStep, sourceListing = listing) => {
      const sequence = getWizardStepSequence(getListingWizardFormType(sourceListing));
      const index = sequence.indexOf(fromStep);
      return sequence[Math.min(index + 1, sequence.length - 1)] || fromStep;
    },
    [listing]
  );

  const resolvePreviousStep = useCallback(
    (fromStep, sourceListing = listing) => {
      const sequence = getWizardStepSequence(getListingWizardFormType(sourceListing));
      const index = sequence.indexOf(fromStep);
      return sequence[Math.max(index - 1, 0)] || fromStep;
    },
    [listing]
  );

  const goNext = useCallback(() => {
    goToStep(resolveNextStep(currentStep));
  }, [currentStep, goToStep, resolveNextStep]);

  const goPrevious = useCallback(() => {
    goToStep(resolvePreviousStep(currentStep));
  }, [currentStep, goToStep, resolvePreviousStep]);

  const saveStep = useCallback(
    async (step, payload, { advance = true } = {}) => {
      setIsSaving(true);

      try {
        const draftListing = await ensureDraftListing();
        const updatedListing = await saveListingStepApi(
          draftListing._id,
          step,
          payload
        );

        storeListing(updatedListing);

        if (advance) {
          updateUrl(updatedListing._id, resolveNextStep(step, updatedListing));
          scrollWizardToTop();
        } else if (!singlePage || !listingId) {
          updateUrl(updatedListing._id, step);
        }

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
    [ensureDraftListing, resolveNextStep, showToast, updateUrl, singlePage, listingId]
  );

  const saveMedia = useCallback(
    async (formData, { advance = true } = {}) => {
      if (!listingRef.current?._id) {
        throw new Error("Listing not initialized yet");
      }

      setIsSaving(true);

      try {
        const updatedListing = await saveListingMediaApi(
          listingRef.current._id,
          formData
        );

        storeListing(updatedListing);

        if (advance) {
          goNext();
        }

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
    [goNext, showToast]
  );

  const [showDraftSavedModal, setShowDraftSavedModal] = useState(false);

  const saveDraft = useCallback(async () => {
    if (!listing?._id) {
      showToast("Please select a category before saving a draft.", "error");
      return;
    }

    try {
      await saveAsDraftApi(listing._id);
      setShowDraftSavedModal(true);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to save draft";
      showToast(message, "error");
    }
  }, [listing, showToast]);

  const dismissDraftSavedModal = useCallback(() => {
    setShowDraftSavedModal(false);
  }, []);

  const updateListingPreview = useCallback((patch) => {
    setListing((previous) => (previous ? { ...previous, ...patch } : previous));
  }, []);

  const submitListing = useCallback(async () => {
    if (!listingRef.current?._id) return;

    setIsSaving(true);

    try {
      const submittedListing = await submitListingApi(listingRef.current._id);
      storeListing(submittedListing);
      if (singlePage) updateUrl(submittedListing._id, 11);
      else goToStep(11);
      return submittedListing;
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to submit your listing. Please try again.";
      showToast(message, "error");
      throw error;
    } finally {
      setIsSaving(false);
    }
  }, [goToStep, showToast, singlePage, updateUrl]);

  const value = {
    listing,
    currentStep,
    currentStepPosition,
    totalSteps,
    listingFormType,
    isInitializing,
    initError,
    isSaving,
    goToStep,
    goNext,
    goPrevious,
    saveStep,
    saveMedia,
    saveDraft,
    submitListing,
    updateListingPreview,
    showDraftSavedModal,
    dismissDraftSavedModal,
  };

  return (
    <ListingWizardContext.Provider value={value}>
      {children}
    </ListingWizardContext.Provider>
  );
};

export const useListingWizard = () => {
  const context = useContext(ListingWizardContext);

  if (!context) {
    throw new Error("useListingWizard must be used within a ListingWizardProvider");
  }

  return context;
};
