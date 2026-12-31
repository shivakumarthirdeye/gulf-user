import apiClient from "@/services/apiClient";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import { INITIAL_DRAFT } from "../constants/dealerSteps";
import axios from "axios";

const TOUR_VIDEO_MAX_BYTES = 200 * 1024 * 1024;
const VIDEO_PART_CONCURRENCY = 3;
const VIDEO_PART_RETRY_LIMIT = 3;
const DEFAULT_VIDEO_PART_SIZE = 8 * 1024 * 1024;

const DAY_ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const getTourVideoUploadSessionKey = (file) =>
  `gic-dealer-tour-video:${file.name}:${file.size}:${file.lastModified}`;

const getVideoContentType = (file) => {
  if (file.type) return file.type;

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mov") return "video/quicktime";
  if (extension === "webm") return "video/webm";
  return "video/mp4";
};

const readTourVideoUploadSession = (file) => {
  try {
    return JSON.parse(localStorage.getItem(getTourVideoUploadSessionKey(file)) || "null");
  } catch {
    return null;
  }
};

const writeTourVideoUploadSession = (file, session) => {
  localStorage.setItem(getTourVideoUploadSessionKey(file), JSON.stringify(session));
};

const clearTourVideoUploadSession = (file) => {
  localStorage.removeItem(getTourVideoUploadSessionKey(file));
};

// Server stores hours as an object keyed by day: { mon: {open, opens, closes}, ... }
// Client works with hours as an array: [{ day: "mon", open, opens, closes }, ...]
function hoursArrayToObject(hoursArray) {
  if (!Array.isArray(hoursArray)) return undefined;

  const obj = {};

  for (const item of hoursArray) {
    if (!item?.day) continue;

    obj[item.day] = {
      open: Boolean(item.open),
      open24Hours: Boolean(item.open24Hours),
      opens: item.opens || "",
      closes: item.closes || "",
    };
  }

  return obj;
}

function hoursObjectToArray(hoursObj) {
  if (!hoursObj || Array.isArray(hoursObj) || typeof hoursObj !== "object") {
    return undefined;
  }

  return DAY_ORDER.map((day) => ({
    day,
    open: Boolean(hoursObj[day]?.open),
    open24Hours: Boolean(hoursObj[day]?.open24Hours),
    opens: hoursObj[day]?.opens || "",
    closes: hoursObj[day]?.closes || "",
  }));
}

// Server stores the maps link as "mapsLink" (Dealer schema); the client
// reads/writes "googleMapsUrl" everywhere (LocationStep.jsx, PreviewStep.jsx).
// Since the schema is strict, sending "googleMapsUrl" straight to the server
// gets silently dropped — it's not a declared field, so Mongoose discards it
// on save with no error. That's why the link disappeared on reload: it never
// actually made it into the database under either name.
function locationToServerShape(location) {
  if (!location || typeof location !== "object") return location;

  const { googleMapsUrl, ...rest } = location;

  return {
    ...rest,
    mapsLink: googleMapsUrl ?? location.mapsLink ?? "",
  };
}

function locationFromServerShape(location) {
  if (!location || typeof location !== "object") return location;

  return {
    ...location,
    googleMapsUrl: location.googleMapsUrl || location.mapsLink || "",
  };
}

function normalizeSelectedPlan(selectedPlan) {
  if (!selectedPlan || typeof selectedPlan !== "object") return selectedPlan;

  return {
    ...selectedPlan,
    plan: selectedPlan.plan || null,
  };
}

function normalizeSelectedAddOns(selectedAddOns) {
  if (!Array.isArray(selectedAddOns)) return [];

  return selectedAddOns
    .map((addOn) => {
      if (!addOn || typeof addOn !== "object") return addOn;

      return {
        ...addOn,
        plan: addOn.plan || addOn.addOn || addOn.planId || null,
      };
    })
    .filter((addOn) => (typeof addOn === "object" ? addOn.plan : addOn));
}

function businessToServerShape(business) {
  if (!business || typeof business !== "object") return business;

  const payload = { ...business };
  delete payload.businessType;
  delete payload.tradeLicenceName;
  delete payload.tradeLicenseUploadPending;
  return payload;
}


export function mergeDraft(current = INITIAL_DRAFT, patch = {}) {
  return {
    ...current,
    ...patch,

    business: {
      ...(current.business || {}),
      ...(patch.business || {}),
      businessType: "",
    },

    branding: {
      ...(current.branding || {}),
      ...(patch.branding || {}),
      // Server returns the cover banner as "coverBannerUrl"; the client
      // reads it as "coverUrl" everywhere (BrandingStep.jsx, dealerValidation.js).
      // Without this remap, coverUrl only gets set right after a fresh upload
      // (BrandingStep.jsx's upload() does it manually) — on reload via
      // getDraft(), the raw coverBannerUrl comes through and coverUrl is
      // never populated, so the saved cover banner doesn't show.
      coverUrl:
        patch.branding?.coverUrl ??
        patch.branding?.coverBannerUrl ??
        current.branding?.coverUrl ??
        "",
    },

    location: {
      ...(current.location || {}),
      ...(patch.location || {}),
      // Same remap pattern as coverUrl above — server field is "mapsLink",
      // client field is "googleMapsUrl". Normalize here defensively in case
      // a raw un-converted server object ever reaches mergeDraft directly
      // (getDraft/saveDraft in this file already convert it, but this keeps
      // mergeDraft safe on its own too).
      googleMapsUrl:
        patch.location?.googleMapsUrl ??
        patch.location?.mapsLink ??
        current.location?.googleMapsUrl ??
        "",
    },

    plan: {
      ...(current.plan || {}),
      ...(patch.plan || {}),
    },

    selectedPlan: normalizeSelectedPlan({
      ...(current.selectedPlan || {}),
      ...(patch.selectedPlan || {}),
    }),

    selectedAddOns: normalizeSelectedAddOns(
      patch.selectedAddOns ?? current.selectedAddOns ?? []
    ),
    addOnSubscriptions: patch.addOnSubscriptions ?? current.addOnSubscriptions ?? [],

    payment: {
      ...(current.payment || {}),
      ...(patch.payment || {}),
    },

    hours:
      hoursObjectToArray(patch.hours) ??
      (Array.isArray(patch.hours) ? patch.hours : undefined) ??
      current.hours ??
      [],

    documents: patch.documents ?? current.documents ?? [],
  };
}



function unwrap(response) {
  return response?.data?.data ?? response?.data ?? response;
}



export const dealerApi = {


  /*
  |--------------------------------------------------------------------------
  | Check Existing Dealer Profile
  |--------------------------------------------------------------------------
  */

  async checkDealerProfile() {

    const response =
      await apiClient.get(
        API_ENDPOINTS.DEALER.CHECK_PROFILE
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Fetch Dealer Draft
  |--------------------------------------------------------------------------
  */

  async getDraft() {

    const response =
      await apiClient.get(
        API_ENDPOINTS.DEALER.DRAFT
      );

    const data = unwrap(response);

    // Server returns hours as {mon: {...}, ...} and the maps link as
    // "mapsLink" — convert both to the shapes the wizard steps expect.
    return {
      ...data,
      hours: hoursObjectToArray(data?.hours) ?? [],
      location: locationFromServerShape(data?.location),
    };

  },



  /*
  |--------------------------------------------------------------------------
  | Save Dealer Draft
  |--------------------------------------------------------------------------
  */

  async saveDraft(payload) {

    // Convert the client's array shape / field names to what the Dealer
    // schema actually declares, so Mongoose doesn't silently drop either
    // one on a shape/name mismatch.
    const serverPayload = {
      ...payload,
      business: businessToServerShape(payload.business),
      hours: hoursArrayToObject(payload.hours),
      location: locationToServerShape(payload.location),
      selectedPlan: normalizeSelectedPlan(payload.selectedPlan),
      selectedAddOns: normalizeSelectedAddOns(payload.selectedAddOns),
    };

    const response =
      await apiClient.patch(
        API_ENDPOINTS.DEALER.DRAFT,
        serverPayload
      );

    const data = unwrap(response);

    // Convert the saved response back to client shape before it flows into
    // mergeDraft/setDraft in useDealerOnboarding.js.
    return {
      ...data,
      hours: hoursObjectToArray(data?.hours) ?? [],
      location: locationFromServerShape(data?.location),
    };

  },



  /*
  |--------------------------------------------------------------------------
  | Subscription Plans
  |--------------------------------------------------------------------------
  */

  async getPlans() {

    const response =
      await apiClient.get(
        API_ENDPOINTS.DEALER.PLANS
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Addon Plans
  |--------------------------------------------------------------------------
  */

  async getAddonPlans() {

    const response =
      await apiClient.get(
        API_ENDPOINTS.DEALER.ADDON_PLANS
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Submit Dealer Plan
  |--------------------------------------------------------------------------
  */

  async submit({
    dealerId,
    planId,
    durationDays,
    addOnPlanIds = [],
  }) {


    const response =
      await apiClient.post(
        API_ENDPOINTS.DEALER.SUBMIT,
        {
          dealerId,
          planId,
          durationDays,
          addOnPlanIds,
        }
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Complete Payment
  |--------------------------------------------------------------------------
  */

  async pay({
    dealerId,
    paymentMethod,
  }) {


    const response =
      await apiClient.post(
        API_ENDPOINTS.DEALER.PAYMENT,
        {
          dealerId,
          paymentMethod,
        }
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Resubmit Dealer Application
  |--------------------------------------------------------------------------
  */

  async resubmit() {

    const response =
      await apiClient.post(
        "/dealer/resubmit"
      );

    const data = unwrap(response);

    return {
      ...data,
      hours: hoursObjectToArray(data?.hours) ?? [],
      location: locationFromServerShape(data?.location),
    };

  },



  /*
  |--------------------------------------------------------------------------
  | Dealer Current Status
  |--------------------------------------------------------------------------
  */

  async getStatus() {

    const response =
      await apiClient.get(
        API_ENDPOINTS.DEALER.STATUS
      );


    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Upload Dealer Document
  |--------------------------------------------------------------------------
  | Uploads the Trade License Certificate using multipart/form-data.
  | NOTE: this endpoint (/dealer/upload-document) is trade-license-only —
  | the server hardcodes every upload through it as the Trade License
  | Certificate regardless of the "name" sent. Do NOT use this for logo
  | or cover banner — use updateLogo / updateCoverBanner below instead.
  |--------------------------------------------------------------------------
  */

  async uploadDocument(file, name) {


    const formData =
      new FormData();



    formData.append(
      "document",
      file
    );



    formData.append(
      "name",
      name
    );



    const response =
      await apiClient.post(
        "/dealer/upload-document",
        formData,
        {
          headers:{
            "Content-Type":
              "multipart/form-data",
          },
        }
      );



    const data = unwrap(response);

    if (Array.isArray(data)) {
      const tradeLicenseDocument = [...data]
        .reverse()
        .find(
          (document) =>
            document?.type === "TRADE_LICENSE_CERTIFICATE" ||
            document?.name === "Trade License Certificate" ||
            document?.name === "Trade Licence Certificate"
        );

      return {
        documents: data,
        tradeLicenseUrl: tradeLicenseDocument?.url || "",
        tradeLicenseDocument,
      };
    }

    return {
      documents: data?.documents || [],
      tradeLicenseUrl:
        data?.tradeLicenseUrl || data?.tradeLicenseDocument?.url || "",
      tradeLicenseDocument: data?.tradeLicenseDocument || null,
    };

  },



  /*
  |--------------------------------------------------------------------------
  | Update Dealer Logo
  |--------------------------------------------------------------------------
  | Returns the flattened dealer profile (dealerService.getProfile), which
  | has a top-level `logoUrl` field.
  |--------------------------------------------------------------------------
  */

  async updateLogo(file) {

    const formData =
      new FormData();

    // field name must match upload.single("logo") in dealer.routes.js
    formData.append(
      "logo",
      file
    );

    const response =
      await apiClient.patch(
        "/dealer/profile/logo",
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

    return unwrap(response);

  },



  /*
  |--------------------------------------------------------------------------
  | Update Dealer Cover Banner
  |--------------------------------------------------------------------------
  | Returns the flattened dealer profile (dealerService.getProfile), which
  | has a top-level `coverBannerUrl` field.
  |--------------------------------------------------------------------------
  */

  async updateCoverBanner(file) {

    const formData =
      new FormData();

    // field name must match upload.single("coverBanner") in dealer.routes.js
    formData.append(
      "coverBanner",
      file
    );

    const response =
      await apiClient.patch(
        "/dealer/profile/cover-banner",
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

    return unwrap(response);

  },

  async uploadShowroomGallery(files) {

    const imageFiles = Array.from(files || []);

    if (!imageFiles.length) {
      throw new Error("At least one showroom image is required");
    }

    const formData =
      new FormData();

    imageFiles.forEach((file) => {
      formData.append("showroomGallery", file);
    });

    const response =
      await apiClient.post(
        "/dealer/profile/showroom-gallery",
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

    return unwrap(response);

  },

  async removeShowroomGalleryImage({ imageKey, imageUrl }) {

    if (!imageKey && !imageUrl) {
      throw new Error("Showroom image is required");
    }

    const response =
      await apiClient.delete(
        "/dealer/profile/showroom-gallery",
        {
          data: {
            imageKey,
            imageUrl,
          },
        }
      );

    return unwrap(response);

  },

  async uploadShowroomTourVideo(file, onProgress) {

    if (!file) {
      throw new Error("Showroom tour video is required");
    }

    if (file.size > TOUR_VIDEO_MAX_BYTES) {
      throw new Error("Showroom tour video must be 200MB or smaller");
    }

    const contentType = getVideoContentType(file);
    const existingSession = readTourVideoUploadSession(file);
    const session =
      existingSession?.key && existingSession?.uploadId
        ? existingSession
        : unwrap(
            await apiClient.post(
              "/dealer/profile/tour-video/multipart/start",
              {
                fileName: file.name,
                contentType,
                fileSize: file.size,
              }
            )
          );

    const partSize = session.partSize || DEFAULT_VIDEO_PART_SIZE;
    const totalParts = Math.ceil(file.size / partSize);
    const uploadedParts = new Map(
      (session.uploadedParts || []).map((part) => [part.partNumber, part])
    );
    const inFlightProgress = new Map();

    const persist = () => {
      writeTourVideoUploadSession(file, {
        ...session,
        uploadedParts: Array.from(uploadedParts.values()),
      });
    };

    const reportProgress = () => {
      const completedBytes = Array.from(uploadedParts.keys()).reduce((total, partNumber) => {
        const start = (partNumber - 1) * partSize;
        const end = Math.min(start + partSize, file.size);
        return total + (end - start);
      }, 0);
      const activeBytes = Array.from(inFlightProgress.values()).reduce(
        (total, loaded) => total + loaded,
        0
      );
      onProgress?.(Math.min(100, Math.round(((completedBytes + activeBytes) / file.size) * 100)));
    };

    persist();

    const uploadPart = async (partNumber) => {
      if (uploadedParts.has(partNumber)) {
        reportProgress();
        return;
      }

      const start = (partNumber - 1) * partSize;
      const end = Math.min(start + partSize, file.size);
      const blob = file.slice(start, end);

      for (let attempt = 1; attempt <= VIDEO_PART_RETRY_LIMIT; attempt += 1) {
        try {
          const { uploadUrl } = unwrap(
            await apiClient.post(
              "/dealer/profile/tour-video/multipart/part-url",
              {
                key: session.key,
                uploadId: session.uploadId,
                partNumber,
              }
            )
          );
          const response = await axios.put(uploadUrl, blob, {
            onUploadProgress: (event) => {
              inFlightProgress.set(partNumber, event.loaded || 0);
              reportProgress();
            },
          });
          const eTag = response.headers?.etag || response.headers?.ETag;

          if (!eTag) {
            throw new Error("Video upload failed because S3 did not return an ETag header");
          }

          inFlightProgress.delete(partNumber);
          uploadedParts.set(partNumber, { partNumber, eTag });
          persist();
          reportProgress();
          return;
        } catch (error) {
          inFlightProgress.delete(partNumber);
          if (attempt === VIDEO_PART_RETRY_LIMIT) throw error;
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        }
      }
    };

    let nextPartNumber = 1;
    await Promise.all(
      Array.from({ length: Math.min(VIDEO_PART_CONCURRENCY, totalParts) }, async () => {
        while (nextPartNumber <= totalParts) {
          const partNumber = nextPartNumber;
          nextPartNumber += 1;
          await uploadPart(partNumber);
        }
      })
    );

    const profile = unwrap(
      await apiClient.post(
        "/dealer/profile/tour-video/multipart/complete",
        {
          key: session.key,
          uploadId: session.uploadId,
          fileName: file.name,
          contentType,
          fileSize: file.size,
          parts: Array.from(uploadedParts.values()).sort((a, b) => a.partNumber - b.partNumber),
        }
      )
    );

    clearTourVideoUploadSession(file);
    onProgress?.(100);

    return profile;

  },


};





/*
|--------------------------------------------------------------------------
| Standalone Plans API
|--------------------------------------------------------------------------
*/

export const getDealerPlans = async () => {


  const response =
    await apiClient.get(
      API_ENDPOINTS.DEALER.PLANS
    );


  return unwrap(response);

};



export default dealerApi;

export const verifyTapPaymentApi = async (tapId) => {
  const response = await apiClient.get("/payments/tap/return", {
    params: { tap_id: tapId },
  });

  return unwrap(response);
};
