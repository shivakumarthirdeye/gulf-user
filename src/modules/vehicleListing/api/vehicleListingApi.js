import apiClient from "@/services/apiClient";
import { withLanguageParam } from "@/i18n/language";
import axios from "axios";

const BASE_URL = "/vehicle-listings";

export const getPublicListingMapApi = async (listingId, signal) => {
  const response = await apiClient.get(
    `${BASE_URL}/public/${encodeURIComponent(listingId)}/map`,
    { signal }
  );
  return response.data.data;
};

export const previewListingMapApi = async (mapsLink, country, signal) => {
  const response = await apiClient.post(
    `${BASE_URL}/map-preview`,
    { mapsLink, country },
    { signal }
  );
  return response.data.data;
};


export const updateListingPriceApi = async (listingId, payload) => {
  const response = await apiClient.patch(`${BASE_URL}/${listingId}/price`, payload);
  return response.data.data;
};
const VIDEO_PART_CONCURRENCY = 3;
const VIDEO_PART_RETRY_LIMIT = 3;
const DEFAULT_VIDEO_PART_SIZE = 8 * 1024 * 1024;
const IMAGE_UPLOAD_CONCURRENCY = 3;
const IMAGE_UPLOAD_TIMEOUT_MS = 120000;
const BROCHURE_UPLOAD_TIMEOUT_MS = 120000;

const getVideoUploadSessionKey = (listingId, file) =>
  `gic-video-upload:${listingId}:${file.name}:${file.size}:${file.lastModified}`;

const getVideoContentType = (file) => {
  if (file.type) return file.type;

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mov") return "video/quicktime";
  if (extension === "webm") return "video/webm";
  return "video/mp4";
};

const readVideoUploadSession = (listingId, file) => {
  if (typeof window === "undefined") return null;

  try {
    return JSON.parse(localStorage.getItem(getVideoUploadSessionKey(listingId, file)) || "null");
  } catch {
    return null;
  }
};

const writeVideoUploadSession = (listingId, file, session) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(getVideoUploadSessionKey(listingId, file), JSON.stringify(session));
};

const clearVideoUploadSession = (listingId, file) => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(getVideoUploadSessionKey(listingId, file));
};

const createListingVideoMultipartUploadApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/video/multipart/start`,
    payload
  );
  return response.data.data;
};

const getListingVideoPartUploadUrlApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/video/multipart/part-url`,
    payload
  );
  return response.data.data;
};

const completeListingVideoMultipartUploadApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/video/multipart/complete`,
    payload
  );
  return response.data.data;
};

const startListingImageDirectUploadApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/images/direct/start`,
    payload
  );
  return response.data.data;
};

const startListingBrochureDirectUploadApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/brochure/direct/start`,
    payload
  );
  return response.data.data;
};

export const completeListingImageDirectUploadApi = async (listingId, payload) => {
  const response = await apiClient.post(
    `${BASE_URL}/${listingId}/images/direct/complete`,
    payload
  );
  return response.data.data;
};

const getImageContentType = (file) => {
  if (file.type) return file.type;

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  return "image/jpeg";
};

const uploadListingImageDirectApi = async ({ listingId, file }) => {
  const contentType = getImageContentType(file);
  const upload = await startListingImageDirectUploadApi(listingId, {
    fileName: file.name,
    contentType,
    fileSize: file.size,
  });

  await axios.put(upload.uploadUrl, file, {
    headers: { "Content-Type": contentType },
    timeout: IMAGE_UPLOAD_TIMEOUT_MS,
  });

  return {
    key: upload.key,
    url: upload.url,
  };
};

export const uploadListingImagesDirectApi = async ({ listingId, files = [], uploadCache }) => {
  const results = new Array(files.length);
  let nextIndex = 0;

  const workers = Array.from(
    { length: Math.min(IMAGE_UPLOAD_CONCURRENCY, files.length) },
    async () => {
      while (nextIndex < files.length) {
        const currentIndex = nextIndex;
        nextIndex += 1;
        const file = files[currentIndex];
        let request = uploadCache?.get(file);
        if (!request) {
          request = uploadListingImageDirectApi({ listingId, file });
          uploadCache?.set(file, request);
          request.catch(() => uploadCache?.delete(file));
        }
        results[currentIndex] = await request;
      }
    }
  );

  await Promise.all(workers);
  return results;
};

export const uploadListingBrochureDirectApi = async ({ listingId, file }) => {
  const contentType = file.type || "application/pdf";
  const upload = await startListingBrochureDirectUploadApi(listingId, {
    fileName: file.name,
    contentType,
    fileSize: file.size,
  });

  await axios.put(upload.uploadUrl, file, {
    headers: { "Content-Type": contentType },
    timeout: BROCHURE_UPLOAD_TIMEOUT_MS,
  });

  return {
    key: upload.key,
    url: upload.url,
  };
};

export const uploadListingVideoMultipartApi = async ({
  listingId,
  file,
  onProgress,
}) => {
  const existingSession = readVideoUploadSession(listingId, file);
  const contentType = getVideoContentType(file);
  const session =
    existingSession?.key && existingSession?.uploadId
      ? existingSession
      : await createListingVideoMultipartUploadApi(listingId, {
          fileName: file.name,
          contentType,
          fileSize: file.size,
        });

  const partSize = session.partSize || DEFAULT_VIDEO_PART_SIZE;
  const totalParts = Math.ceil(file.size / partSize);
  const uploadedParts = new Map(
    (session.uploadedParts || []).map((part) => [part.partNumber, part])
  );
  const inFlightProgress = new Map();

  const persist = () => {
    writeVideoUploadSession(listingId, file, {
      ...session,
      uploadedParts: Array.from(uploadedParts.values()),
    });
  };

  persist();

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
    const percent = Math.min(100, Math.round(((completedBytes + activeBytes) / file.size) * 100));
    onProgress?.(percent);
  };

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
        const { uploadUrl } = await getListingVideoPartUploadUrlApi(listingId, {
          key: session.key,
          uploadId: session.uploadId,
          partNumber,
        });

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
        uploadedParts.set(partNumber, {
          partNumber,
          eTag,
        });
        persist();
        reportProgress();
        return;
      } catch (error) {
        inFlightProgress.delete(partNumber);

        if (attempt === VIDEO_PART_RETRY_LIMIT) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      }
    }
  };

  let nextPartNumber = 1;
  const workers = Array.from(
    { length: Math.min(VIDEO_PART_CONCURRENCY, totalParts) },
    async () => {
      while (nextPartNumber <= totalParts) {
        const partNumber = nextPartNumber;
        nextPartNumber += 1;
        await uploadPart(partNumber);
      }
    }
  );

  await Promise.all(workers);

  const listing = await completeListingVideoMultipartUploadApi(listingId, {
    key: session.key,
    uploadId: session.uploadId,
    fileName: file.name,
    contentType,
    fileSize: file.size,
    parts: Array.from(uploadedParts.values()).sort((a, b) => a.partNumber - b.partNumber),
  });

  clearVideoUploadSession(listingId, file);
  onProgress?.(100);

  return listing;
};

export const createDraftListingApi = async () => {
  try {
    const response = await apiClient.post(BASE_URL);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: createDraftListingApi]", error);
    throw error;
  }
};
export const getPublicListingByIdApi = async (listingId) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/public/${listingId}`, {
      params: withLanguageParam(),
    });
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: getPublicListingByIdApi]", error);
    throw error;
  }
};

export const reportPublicListingApi = async (listingId, payload) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/public/${listingId}/report`, payload);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: reportPublicListingApi]", error);
    throw error;
  }
};

export const getRecentViewedListingsApi = async (params = {}) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/recent-views`, {
      params: withLanguageParam(params),
    });
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: getRecentViewedListingsApi]", error);
    throw error;
  }
};

export const comparePublicListingsApi = async (vehicleIds) => {
  try {
    const response = await apiClient.post(
      `${BASE_URL}/compare`,
      { vehicleIds },
      { params: withLanguageParam() },
    );
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: comparePublicListingsApi]", error);
    throw error;
  }
};

export const getPublicSellerProfileApi = async (sellerId, params = {}) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/sellers/${sellerId}`, {
      params: withLanguageParam(params),
    });
    return response.data.data;
  } catch (error) {
    // A 404 here is expected, not exceptional: this hits the *public*
    // seller directory, which has no record for a dealer until their
    // profile is published/approved. Callers mid-onboarding (e.g.
    // PreviewStep.jsx) already handle this gracefully by falling back to
    // an empty list, so logging it as an error every time is just noise.
    // Genuine failures (network errors, 5xx, etc.) still log normally.
    if (error?.response?.status !== 404) {
      console.error("[vehicleListingApi.js: getPublicSellerProfileApi]", error);
    }
    throw error;
  }
};

export const recordPublicDealerProfileViewApi = async (sellerId) => {
  const response = await apiClient.post(`${BASE_URL}/sellers/${encodeURIComponent(sellerId)}/views`);
  return response.data.data;
};

export const ratePublicDealerApi = async (sellerId, rating) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/sellers/${sellerId}/rating`, {
      rating,
    });
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: ratePublicDealerApi]", error);
    throw error;
  }
};

export const getListingByIdApi = async (listingId) => {
  try {
    const response = await apiClient.get(`${BASE_URL}/${listingId}`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: getListingByIdApi]", error);
    throw error;
  }
};


export const getMyListingsApi = async (params) => {
  try {
    const response = await apiClient.get(BASE_URL, { params });
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: getMyListingsApi]", error);
    throw error;
  }
};

export const saveListingStepApi = async (listingId, step, payload) => {
  try {
    const response = await apiClient.patch(
      `${BASE_URL}/${listingId}/step/${step}`,
      payload
    );
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: saveListingStepApi]", error);
    throw error;
  }
};

export const saveListingMediaApi = async (listingId, formData) => {
  try {
    const response = await apiClient.patch(
      `${BASE_URL}/${listingId}/media`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: saveListingMediaApi]", error);
    throw error;
  }
};

export const saveAsDraftApi = async (listingId) => {
  try {
    const response = await apiClient.patch(`${BASE_URL}/${listingId}/draft`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: saveAsDraftApi]", error);
    throw error;
  }
};

export const submitListingApi = async (listingId) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/${listingId}/submit`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: submitListingApi]", error);
    throw error;
  }
};

export const resubmitListingApi = async (listingId) => {
  try {
    const response = await apiClient.post(`${BASE_URL}/${listingId}/resubmit`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: resubmitListingApi]", error);
    throw error;
  }
};

export const deleteDraftListingApi = async (listingId) => {
  try {
    const response = await apiClient.delete(`${BASE_URL}/${listingId}`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: deleteDraftListingApi]", error);
    throw error;
  }
};

export const toggleListingActiveApi = async (listingId) => {
  try {
    const response = await apiClient.patch(`${BASE_URL}/${listingId}/toggle-active`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: toggleListingActiveApi]", error);
    throw error;
  }
};

export const toggleListingSoldApi = async (listingId) => {
  try {
    const response = await apiClient.patch(`${BASE_URL}/${listingId}/toggle-sold`);
    return response.data.data;
  } catch (error) {
    console.error("[vehicleListingApi.js: toggleListingSoldApi]", error);
    throw error;
  }
};
