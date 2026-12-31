"use client";

// src/modules/dealer/components/steps/BrandingStep.jsx
import { useState } from "react";
import { Image as ImageIcon, Plus, X } from "lucide-react";
import { StepHeading } from "../shared/FormFields";
import { dealerApi } from "../../api/dealerApi";

const IMAGE_MAX_MB = 5;
const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;
const IMAGE_SIZE_ERROR = `Each image must be ${IMAGE_MAX_MB} MB or smaller`;

function UploadBox({ title, subtitle, preview, fileName, error, onFile, onRemove, previewClassName = "h-24" }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 text-center hover:border-blue-400">
      <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center">
        {preview ? (
          <img
            src={preview}
            alt={title}
            className={`mb-3 w-full rounded-lg object-cover ${previewClassName}`}
          />
        ) : (
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200">
            <ImageIcon className="text-slate-500" />
          </div>
        )}
        <span className="font-semibold text-slate-800">
          {fileName || title}
        </span>
        <span className="mt-1 text-xs text-slate-400">{subtitle}</span>
        {error && <span className="mt-2 text-xs text-red-500">{error}</span>}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(event) => {
            onFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      {preview ? (
        <div className="mt-4 flex justify-center gap-2">
          <label className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
            Replace
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(event) => {
                onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Remove
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function BrandingStep({ draft, updateDraft, errors, plans = [] }) {
  const branding = draft.branding;
  const [uploadErrors, setUploadErrors] = useState({});
  const [tourVideoProgress, setTourVideoProgress] = useState(0);

  // A fresh local blob preview (this session) wins if present; otherwise
  // fall back to the persisted server URL from a previous save/draft, so
  // reopening the wizard shows what's already been uploaded instead of
  // an empty upload box.
  //
  // Cover banner fallback also checks "coverBannerUrl" because that's the
  // field name the server actually uses (see updateCoverBanner in
  // dealerApi.js) — when the draft is loaded via getDraft() -> mergeDraft(),
  // the raw server key can come through unrenamed, so we check both here
  // rather than relying on mergeDraft to have already renamed it.
  const logoDisplay = branding.logoPreview || branding.logoUrl || "";
  const coverDisplay =
    branding.coverPreview ||
    branding.coverUrl ||
    branding.coverBannerUrl ||
    "";
  const showroomGallery = Array.isArray(branding.showroomGallery)
    ? branding.showroomGallery
    : [];
  const showroomTourVideo = branding.showroomTourVideo || null;
  const selectedPlanId =
    draft?.selectedPlan?.plan || draft?.selectedPlan?._id || draft?.plan?.id;
  const selectedPlan = plans.find(
    (plan) => String(plan?._id || "") === String(selectedPlanId || "")
  );
  const showroomImageLimitValue =
    selectedPlan?.maxPhotos ??
    draft?.selectedPlan?.maxPhotos ??
    draft?.plan?.maxPhotos ??
    null;
  const showroomImageLimit =
    showroomImageLimitValue === null || showroomImageLimitValue === undefined
      ? null
      : Number(showroomImageLimitValue);
  const remainingShowroomImages =
    showroomImageLimit === null || Number.isNaN(showroomImageLimit)
      ? null
      : Math.max(showroomImageLimit - showroomGallery.length, 0);

  const upload = async (key, file) => {
    if (!file) return;

    // clear any previous error for this box before retrying
    setUploadErrors((prev) => ({ ...prev, [key]: "" }));

    if (file.size > IMAGE_MAX_BYTES) {
      setUploadErrors((prev) => ({ ...prev, [key]: IMAGE_SIZE_ERROR }));
      return;
    }

    const preview = URL.createObjectURL(file);

    // instant local preview while the upload is in flight
    updateDraft({
      branding: {
        [`${key}Name`]: file.name,
        [`${key}Preview`]: preview,
      },
    });

    try {
      // NOTE: this used to go through dealerApi.uploadDocument(), which is
      // the trade-license endpoint on the server — it ignored the "name" we
      // sent, always stored the file as the Trade License Certificate, and
      // overwrote any existing one. Logo/cover banner have their own
      // dedicated endpoints, which is what these call instead.
      const profile =
        key === "logo"
          ? await dealerApi.updateLogo(file)
          : await dealerApi.updateCoverBanner(file);

      // server names the cover banner field "coverBannerUrl"; the client
      // keeps using "coverUrl" internally (draft.branding.coverUrl), which
      // is what dealerValidation.js and this component already check.
      const uploadedUrl =
        key === "logo"
          ? profile?.logoUrl || ""
          : profile?.coverBannerUrl || "";

      updateDraft({
        branding: {
          [`${key}Name`]: file.name,
          [`${key}Preview`]: preview,
          [`${key}Url`]: uploadedUrl,
          // also store under the server's own key name, so that after a
          // reload (getDraft -> mergeDraft, which doesn't rename keys),
          // coverDisplay above can still find it via coverBannerUrl even
          // if coverUrl doesn't survive the round trip.
          ...(key === "cover" ? { coverBannerUrl: uploadedUrl } : {}),
        },
      });
    } catch (error) {
      console.log("UPLOAD ERROR", error);

      // Surface the failure instead of silently doing nothing — e.g. if
      // the backend rejects the file for size/dimensions, the user needs
      // to know why the preview didn't actually save.
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Upload failed. Please try a different image.";

      setUploadErrors((prev) => ({ ...prev, [key]: message }));

      // roll back the optimistic preview/name since the upload didn't
      // actually succeed
      updateDraft({
        branding: {
          [`${key}Name`]: branding[`${key}Name`] || "",
          [`${key}Preview`]: branding[`${key}Preview`] || "",
        },
      });
    }
  };

  const removeUpload = (key) => {
    updateDraft({
      branding: {
        [`${key}Name`]: "",
        [`${key}Preview`]: "",
        [`${key}Url`]: "",
        ...(key === "cover" ? { coverBannerUrl: "" } : {}),
      },
    });
  };

  const isApproved = String(draft?.status || "").toUpperCase() === "APPROVED";

  const uploadGallery = async (files) => {
    const imageFiles = Array.from(files || []);

    if (!imageFiles.length) return;

    setUploadErrors((prev) => ({ ...prev, showroomGallery: "" }));

    const oversizedImage = imageFiles.find((file) => file.size > IMAGE_MAX_BYTES);

    if (oversizedImage) {
      setUploadErrors((prev) => ({
        ...prev,
        showroomGallery: `${oversizedImage.name} is too large. ${IMAGE_SIZE_ERROR}.`,
      }));
      return;
    }

    if (remainingShowroomImages !== null) {
      if (remainingShowroomImages <= 0) {
        setUploadErrors((prev) => ({
          ...prev,
          showroomGallery: `Your selected plan allows a maximum of ${showroomImageLimit} showroom images.`,
        }));
        return;
      }

      if (imageFiles.length > remainingShowroomImages) {
        setUploadErrors((prev) => ({
          ...prev,
          showroomGallery: `You can upload ${remainingShowroomImages} more showroom image${remainingShowroomImages === 1 ? "" : "s"} for this plan.`,
        }));
        return;
      }
    }

    try {
      const profile = await dealerApi.uploadShowroomGallery(imageFiles);

      updateDraft({
        branding: {
          showroomGallery: profile?.showroomGallery || [],
        },
      });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Gallery upload failed. Please try different images.";

      setUploadErrors((prev) => ({ ...prev, showroomGallery: message }));
    }
  };

  const removeGalleryImage = async (image) => {
    const imageKey = image?.key || "";
    const imageUrl = image?.url || (typeof image === "string" ? image : "");

    setUploadErrors((prev) => ({ ...prev, showroomGallery: "" }));

    try {
      const profile = await dealerApi.removeShowroomGalleryImage({
        imageKey,
        imageUrl,
      });

      updateDraft({
        branding: {
          showroomGallery: profile?.showroomGallery || [],
        },
      });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to remove showroom image.";

      setUploadErrors((prev) => ({ ...prev, showroomGallery: message }));
    }
  };

  const uploadTourVideo = async (file) => {
    if (!file) return;

    setUploadErrors((prev) => ({ ...prev, showroomTourVideo: "" }));
    setTourVideoProgress(0);

    try {
      const profile = await dealerApi.uploadShowroomTourVideo(file, setTourVideoProgress);

      updateDraft({
        branding: {
          showroomTourVideo: profile?.showroomTourVideo || null,
        },
      });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Tour video upload failed. Please try a different video.";

      setUploadErrors((prev) => ({ ...prev, showroomTourVideo: message }));
    }
  };

  return (
    <div className="p-4 sm:p-6">
        <StepHeading
          title="Business Branding"
          description="Upload your logo and cover banner. Your live profile preview updates instantly."
        />

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Company Logo <span className="text-red-500">*</span>
            </label>
            <UploadBox
              title="Upload Logo"
              subtitle="PNG, JPG, WEBP, SVG · Max 5 MB"
              preview={logoDisplay}
              fileName={branding.logoName}
              error={errors.logoName || uploadErrors.logo}
              onFile={(file) => upload("logo", file)}
              onRemove={() => removeUpload("logo")}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              Cover Banner <span className="text-red-500">*</span>
            </label>
            <UploadBox
              title="Upload Cover Banner"
              subtitle="Recommended 1600 x 500 px (16:5) · JPG, PNG, WEBP, SVG · Max 5 MB"
              preview={coverDisplay}
              fileName={branding.coverName}
              error={errors.coverName || uploadErrors.cover}
              onFile={(file) => upload("cover", file)}
              onRemove={() => removeUpload("cover")}
              previewClassName="aspect-[16/5]"
            />
          </div>
        </div>

        <div className="mt-8">
          <h3 className="mb-3 text-sm font-semibold text-slate-800">
            Showroom Media
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-5 text-center hover:border-blue-400">
              <span className="font-semibold text-slate-800">Upload Showroom Photos</span>
              <span className="mt-1 text-xs text-slate-400">
                JPG, PNG, WEBP · Max {IMAGE_MAX_MB} MB each · {showroomImageLimit !== null && !Number.isNaN(showroomImageLimit) ? `Up to ${showroomImageLimit} photos` : "Multiple photos"}
              </span>
              {uploadErrors.showroomGallery ? (
                <span className="mt-2 text-xs text-red-500">{uploadErrors.showroomGallery}</span>
              ) : null}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(event) => {
                  uploadGallery(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>

            <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-5 text-center hover:border-blue-400">
              <span className="font-semibold text-slate-800">Upload Tour Video</span>
              <span className="mt-1 text-xs text-slate-400">
                MP4, MOV, WEBM · Max 200 MB
              </span>
              {tourVideoProgress > 0 && tourVideoProgress < 100 ? (
                <span className="mt-2 text-xs font-semibold text-blue-600">
                  Uploading {tourVideoProgress}%
                </span>
              ) : null}
              {uploadErrors.showroomTourVideo ? (
                <span className="mt-2 text-xs text-red-500">{uploadErrors.showroomTourVideo}</span>
              ) : null}
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                className="hidden"
                onChange={(event) => {
                  uploadTourVideo(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>

          {showroomGallery.length ? (
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {showroomGallery.map((image, index) => (
                <div
                  key={image.key || image.url || index}
                  className="group relative overflow-hidden rounded-xl"
                >
                  <img
                    src={image.url || image}
                    alt={`Showroom ${index + 1}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(image)}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm transition hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove showroom image ${index + 1}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {showroomTourVideo?.url ? (
            <video
              src={showroomTourVideo.url}
              controls
              className="mt-4 aspect-video w-full rounded-xl bg-black"
            />
          ) : null}
        </div>

        <div className="mt-8">
          <h3 className="mb-3 text-sm font-semibold text-slate-800">
            Live Header Preview
          </h3>
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            {/*
              FIX: this container was `relative`, which makes it a
              positioned stacking context. Combined with the logo avatar
              below being `static` (unpositioned), the browser always
              painted this cover banner ABOVE the logo wherever the two
              overlapped — regardless of DOM order — hiding the top half
              of the logo behind the banner. Made explicit with z-0 so the
              stacking intent is clear alongside the logo's z-10 below.
            */}
            <div className="relative z-0 flex aspect-[16/5] items-center justify-center bg-slate-100">
              {coverDisplay ? (
                <img
                  src={coverDisplay}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-sm text-slate-400">
                  Cover banner will appear here
                </span>
              )}
            </div>

            <div className="px-5 pb-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-4">
                  {/*
                    FIX: added `relative z-10` so this avatar is a
                    positioned element with a higher stack order than the
                    cover banner above. Without `relative`, this div was
                    `static`, and static elements always paint BELOW
                    positioned elements (the cover banner), no matter
                    which one comes first in the DOM. That's why only the
                    bottom half (outside the overlap zone) was visible.
                  */}
                  <div className="-mt-8 relative z-10 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-slate-100 shadow">
                    {logoDisplay ? (
                      <img
                        src={logoDisplay}
                        alt="Logo preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Plus className="text-slate-400" />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-900">
                        {draft.business.name || "Your Business Name"}
                      </p>
                      {isApproved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          Verified Dealer
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-500">
                      {draft.business.category || "Business Category"} ·{" "}
                      {draft.location.country || "Country"}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
