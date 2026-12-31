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
  getBulkSessionListingsApi,
  submitBulkSessionApi,
} from "../api/bulkListingApi";
import { useToast } from "@/context/ToastContext";

const BulkListingContext = createContext(null);

export const BulkListingProvider = ({ children }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const subscriptionId = searchParams.get("subscriptionId") || "";
  const selectedAddOnPlanIds = searchParams.getAll("addOnPlanIds");

  const buildSessionQuery = useCallback(
    (extra = {}) => {
      const params = new URLSearchParams();
      params.set("subscriptionId", subscriptionId);
      selectedAddOnPlanIds.forEach((planId) =>
        params.append("addOnPlanIds", planId),
      );
      Object.entries(extra).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          params.set(key, String(value));
        }
      });
      return params.toString();
    },
    [selectedAddOnPlanIds, subscriptionId],
  );

  const [listings, setListings] = useState([]);
  const [quota, setQuota] = useState({
    maxListings: null,
    planName: "",
    alreadyUsed: 0,
    draftCount: 0,
    pendingReviewCount: 0,
    reservedCount: 0,
    selectedBumpCount: 0,
    bumpToTopUsage: null,
    remaining: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const latestRequestRef = useRef(0);

  const fetchSession = useCallback(
    async (options) => {
      // options undefined / event object ho to bhi safe: sirf `silent === true` pe silent chalega
      const silent = options?.silent === true;

      if (!subscriptionId) {
        setIsLoading(false);
        return;
      }

      // Har request ko ek id do, taaki purani (late aayi) response naye data ko overwrite na kare
      const requestId = ++latestRequestRef.current;

      try {
        if (!silent) {
          setIsLoading(true);
          setLoadError("");
        }

        const result = await getBulkSessionListingsApi(subscriptionId);

        if (requestId !== latestRequestRef.current) return; // stale response, ignore

        setListings(result.listings || []);
        setQuota({
          maxListings: result.maxListings,
          planName: result.planName,
          alreadyUsed: result.alreadyUsed,
          draftCount: result.draftCount,
          pendingReviewCount: result.pendingReviewCount,
          reservedCount: result.reservedCount,
          selectedBumpCount: result.selectedBumpCount,
          bumpToTopUsage: result.bumpToTopUsage || null,
          remaining: result.remaining,
        });
      } catch (error) {
        if (requestId !== latestRequestRef.current) return;

        // Silent refresh fail ho to poora page error screen mat dikhao,
        // purana data screen pe rehne do
        if (silent) {
          console.error("Silent session refresh failed", error);
          return;
        }

        setLoadError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load your bulk listing session",
        );
      } finally {
        // Sirf latest request hi loading band kare
        if (requestId === latestRequestRef.current) {
          setIsLoading(false);
        }
      }
    },
    [subscriptionId],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSession();
  }, [fetchSession]);

  const goToAllListings = useCallback(() => {
    router.push(`/bulk-listing/all-listings?${buildSessionQuery()}`);
  }, [buildSessionQuery, router]);

  const startNewVehicle = useCallback(() => {
    router.push(`/bulk-listing/add-vehicle?${buildSessionQuery()}`);
  }, [buildSessionQuery, router]);

  const editVehicle = useCallback(
    (listingId, step = 4) => {
      router.push(
        `/bulk-listing/add-vehicle?${buildSessionQuery({ listingId, step })}`,
      );
    },
    [buildSessionQuery, router],
  );

  const submitSession = useCallback(async () => {
    if (!subscriptionId) return;

    setIsSubmitting(true);

    try {
      const result = await submitBulkSessionApi(subscriptionId);
      showToast(
        `${result.submittedCount} listing(s) submitted for review`,
        "success",
      );
      router.push("/profile/my-listings");
      return result;
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to submit listings for review";
      showToast(message, "error");
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [subscriptionId, router, showToast]);

  const value = {
    subscriptionId,
    listings,
    quota,
    isLoading,
    loadError,
    isSubmitting,
    refreshSession: fetchSession,
    goToAllListings,
    startNewVehicle,
    editVehicle,
    submitSession,
  };

  return (
    <BulkListingContext.Provider value={value}>
      {children}
    </BulkListingContext.Provider>
  );
};

export const useBulkListing = () => {
  const context = useContext(BulkListingContext);

  if (!context) {
    throw new Error("useBulkListing must be used within a BulkListingProvider");
  }

  return context;
};
