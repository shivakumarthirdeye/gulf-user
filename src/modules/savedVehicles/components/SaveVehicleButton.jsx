"use client";

import { Bookmark, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ROUTES } from "@/constants/routes";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import {
  getSavedVehicleStatusApi,
  getSavedVehicleStatusesApi,
  removeSavedVehicleApi,
  saveVehicleApi,
} from "@/modules/savedVehicles/api/savedVehicleApi";
import { setPendingSavedVehicle } from "@/modules/savedVehicles/utils/pendingSavedVehicle";

const savedVehicleStatusByIdPromises = new Map();
const pendingStatusResolvers = new Map();
let statusFlushTimer = null;

const flushSavedVehicleStatusBatch = async () => {
  const batch = Array.from(pendingStatusResolvers.entries());
  pendingStatusResolvers.clear();
  statusFlushTimer = null;

  const listingIds = batch.map(([listingId]) => listingId);

  try {
    const data = await getSavedVehicleStatusesApi(listingIds);
    const statusById = new Map(
      (data?.items || []).map((item) => [String(item.listingId), Boolean(item.isSaved)]),
    );

    batch.forEach(([listingId, resolvers]) => {
      resolvers.forEach(({ resolve }) => {
        resolve({ isSaved: statusById.get(listingId) || false });
      });
    });
  } catch (error) {
    batch.forEach(([, resolvers]) => {
      resolvers.forEach(({ reject }) => reject(error));
    });
  }
};

const getBatchedSavedVehicleStatus = (listingId) => {
  const key = String(listingId);

  if (!pendingStatusResolvers.has(key)) {
    pendingStatusResolvers.set(key, []);
  }

  const promise = new Promise((resolve, reject) => {
    pendingStatusResolvers.get(key).push({ resolve, reject });
  });

  if (!statusFlushTimer) {
    statusFlushTimer = window.setTimeout(flushSavedVehicleStatusBatch, 0);
  }

  return promise;
};

const getReturnTo = () => {
  if (typeof window === "undefined") return "/";

  return `${window.location.pathname}${window.location.search}`;
};

const SaveVehicleButton = ({
  listingId,
  initialSaved = false,
  label ,
  savedLabel = "saved",
  className = "",
  iconSize = 19,
  onChanged,
}) => {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { st } = useLanguage();
  const { showToast } = useToast();
  const [savedOverride, setSavedOverride] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const isSaved = savedOverride ?? Boolean(initialSaved);

  useEffect(() => {
    if (!isAuthenticated || initialSaved || !listingId) return undefined;

    let isActive = true;

    const loadSavedStatus = async () => {
      if (!savedVehicleStatusByIdPromises.has(listingId)) {
        savedVehicleStatusByIdPromises.set(
          listingId,
          getBatchedSavedVehicleStatus(listingId)
            .catch(() => getSavedVehicleStatusApi(listingId))
            .finally(() => {
              savedVehicleStatusByIdPromises.delete(listingId);
            }),
        );
      }

      try {
        const data = await savedVehicleStatusByIdPromises.get(listingId);

        if (isActive) {
          setSavedOverride(Boolean(data?.isSaved));
        }
      } catch {
        savedVehicleStatusByIdPromises.delete(listingId);
      }
    };

    loadSavedStatus();

    return () => {
      isActive = false;
    };
  }, [initialSaved, isAuthenticated, listingId]);

  const handleClick = async () => {
    if (!listingId || isSaving) return;

    const returnTo = getReturnTo();

    if (!isAuthenticated) {
      setPendingSavedVehicle(listingId, returnTo);
      router.push(`${ROUTES.LOGIN}?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    setIsSaving(true);

    try {
      if (isSaved) {
        await removeSavedVehicleApi(listingId);
        savedVehicleStatusByIdPromises.delete(listingId);
        setSavedOverride(false);
        onChanged?.(false);
        showToast(st("Vehicle removed from saved list"), "success");
      } else {
        await saveVehicleApi(listingId);
        savedVehicleStatusByIdPromises.delete(listingId);
        setSavedOverride(true);
        onChanged?.(true);
        showToast(st("Vehicle saved"), "success");
      }
    } catch (error) {
      showToast(
        st(error.response?.data?.message || "Unable to update saved vehicle"),
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isSaving || !listingId}
      className={className}
      aria-label={isSaved ? st("Remove saved vehicle") : st("Save vehicle")}
    >
      {isSaving ? (
        <Loader2 size={iconSize} className="animate-spin" />
      ) : (
        <Bookmark size={iconSize} fill={isSaved ? "currentColor" : "none"} strokeWidth={2.5} />
      )}
      <span className="text-[14px] font-regular leading-none">
        {st(isSaved ? savedLabel : label)}
      </span>
    </button>
  );
};

export default SaveVehicleButton;
