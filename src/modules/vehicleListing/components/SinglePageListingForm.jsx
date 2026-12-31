"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useListingWizard } from "../context/ListingWizardContext";
import { useBulkVehicleWizard } from "../context/BulkVehicleWizardContext";
import { ListingSectionContext, SinglePageListingContext, useSinglePageListing, useSinglePageWizard } from "../context/SinglePageListingContext";
import { getSinglePageSteps, saveListingSections } from "../utils/saveListingSections";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { GULF_COUNTRIES } from "../config/gulfLocations.config";
import { useToast } from "@/context/ToastContext";
import SelectionFlowProvider from "./formFields/SelectionFlowProvider";
import Step1Category from "./steps/Step1Category";
import Step2ListingType from "./steps/Step2ListingType";
import Step3Plan from "./steps/Step3Plan";
import Step4VehicleInfo from "./steps/Step4VehicleInfo";
import Step5Specs from "./steps/Step5Specs";
import Step6Features from "./steps/Step6Features";
import Step7Media from "./steps/Step7Media";
import Step8Location from "./steps/Step8Location";
import Step9Pricing from "./steps/Step9Pricing";
import Step10Review from "./steps/Step10Review";
import Step11Done from "./steps/Step11Done";
import "./singlePageListing.css";

const Section = ({ step, register, children }) => {
  const context = useMemo(() => ({ register: (callback) => register(step, callback) }), [register, step]);
  return <ListingSectionContext.Provider value={context}>
    <section id={`listing-section-${step}`} className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <SelectionFlowProvider>{children}</SelectionFlowProvider>
    </section>
  </ListingSectionContext.Provider>;
};

const scrollToSection = (step) => document.getElementById(`listing-section-${step}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
const useReviewWizard = () => useSinglePageListing().reviewWizard;

export const IndividualSinglePageListingForm = () => {
  const wizard = useListingWizard();
  return <SinglePageListingForm key={wizard.listing?._id || "new"} wizard={wizard} />;
};
export const BulkSinglePageListingForm = () => {
  const wizard = useBulkVehicleWizard();
  return <SinglePageListingForm key={wizard.listing?._id || "new"} wizard={wizard} bulk />;
};

const SinglePageListingForm = ({ wizard, bulk = false }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { user } = useAuth();
  const accountCountry = GULF_COUNTRIES.find((country) => country.iso2 === user?.countryIso)?.name || "";
  const latest = useRef(wizard);
  useLayoutEffect(() => { latest.current = wizard; });
  const callbacks = useRef(new Map());
  const payloads = useRef(new Map());
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState({});
  const [completed, setCompleted] = useState(() => !bulk && searchParams.get("step") === "11" && wizard.listing?.status === "PENDING_REVIEW");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const initialScroll = useRef(false);
  const [reviewReady, setReviewReady] = useState(() => !bulk && searchParams.get("paymentStatus") === "CAPTURED");
  const listing = useMemo(() => ({
    ...wizard.listing, ...preview,
    listingType: wizard.listing?.category?.vehicleFormType === "SPECIAL_NUMBER" ? "SALE" : preview.listingType ?? wizard.listing?.listingType,
    location: { ...wizard.listing?.location, ...preview.location,
      country: accountCountry || preview.location?.country || wizard.listing?.location?.country || "",
    },
  }), [wizard.listing, preview, accountCountry]);
  const categoryId = listing.category?._id || listing.category || "";
  const editing = Boolean(listing._id && listing.status !== "DRAFT");
  const isPlate = listing.category?.vehicleFormType === "SPECIAL_NUMBER";
  const sessionQuery = new URLSearchParams();
  if (wizard.subscriptionId) sessionQuery.set("subscriptionId", wizard.subscriptionId);
  searchParams.getAll("addOnPlanIds").forEach((id) => sessionQuery.append("addOnPlanIds", id));
  const backHref = bulk ? `/bulk-listing/all-listings?${sessionQuery}` : "/profile/my-listings";

  useEffect(() => {
    if (wizard.isInitializing || !categoryId || initialScroll.current) return;
    initialScroll.current = true;
    const requested = Number(searchParams.get("step"));
    if (requested > 1 && requested < 11) {
      const frame = requestAnimationFrame(() => scrollToSection(requested));
      return () => cancelAnimationFrame(frame);
    }
  }, [wizard.isInitializing, categoryId, searchParams]);

  const register = useCallback((step, callback) => {
    callbacks.current.set(step, callback);
    return () => callbacks.current.delete(step);
  }, []);
  const collectStep = useCallback(async (step, payload) => {
    payloads.current.set(step, payload);
    return latest.current.listing;
  }, []);
  const updateListingPreview = useCallback((patch) => setPreview((previous) => ({ ...previous, ...patch })), []);
  const invalidateReview = useCallback(() => { setReviewReady(false); setMessage(""); setDirty(true); }, []);
  useLayoutEffect(() => {
    if (!dirty) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const saveCategory = async (nextCategory) => {
    if (busyRef.current) return false;
    if (String(nextCategory) === String(categoryId)) return true;
    if (categoryId && !window.confirm("Changing category reloads the category-specific fields. Unsaved details in those fields will be lost. Continue?")) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      await latest.current.saveStep(1, { category: nextCategory }, { advance: false });
      setPreview({});
      invalidateReview();
      return true;
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Unable to select category. Please retry.");
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const save = async (finish) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage("");
    const steps = getSinglePageSteps({ bulk, specialNumber: isPlate, editing });
    let activeStep = 1;
    try {
      const result = await saveListingSections({
        steps, callbacks: callbacks.current, payloads: payloads.current,
        draft: !finish,
        onStep: (step) => { activeStep = step; },
        persistStep: (step, payload) => latest.current.saveStep(step, payload, { advance: false }),
      });
      const firstInvalid = result.invalidStep;
      if (!result.saved) {
        scrollToSection(firstInvalid);
        setMessage(result.mediaFailed ? "Media could not be saved. Your other completed sections are saved; please retry." : "Please complete the highlighted section before continuing.");
        return;
      }
      setDirty(Boolean(firstInvalid));
      if (!firstInvalid) setPreview({});
      if (!finish) {
        // User APIs persist complete sections; do not claim incomplete inputs were saved.
        setMessage(firstInvalid ? "Completed sections saved. Some incomplete or dependent sections have not been saved; complete the highlighted section before leaving this page." : editing ? "Changes saved." : "Draft saved. You can resume from your listings.");
        if (firstInvalid) scrollToSection(firstInvalid);
        showToast(firstInvalid ? "Completed sections saved; some details are still incomplete" : editing ? "Changes saved" : "Draft saved", firstInvalid ? "info" : "success");
        return;
      }
      if (bulk || editing) {
        showToast(editing ? "Listing changes saved" : "Vehicle saved to your bulk listing session", "success");
        router.push(backHref);
      } else {
        setReviewReady(true);
        requestAnimationFrame(() => scrollToSection(10));
      }
    } catch (error) {
      scrollToSection(activeStep);
      setMessage(error.response?.data?.message || error.message || "Unable to save. Please retry.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const adapter = {
    ...wizard, listing, singlePage: true, isSaving: busy || wizard.isSaving,
    saveCategory, saveStep: collectStep, updateListingPreview,
    saveMedia: (data) => latest.current.saveMedia(data, { advance: false }),
  };
  const reviewWizard = {
    ...wizard,
    goPrevious: () => { invalidateReview(); scrollToSection(9); },
    saveDraft: () => save(false),
    submitListing: async () => {
      const result = await latest.current.submitListing();
      if (result) {
        setCompleted(true);
        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
      }
      return result;
    },
  };

  if (wizard.isInitializing) return <div className="flex min-h-64 items-center justify-center gap-3"><Loader2 className="animate-spin" />Loading vehicle…</div>;
  if (wizard.initError) return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6"><p>{wizard.initError}</p><Link href={backHref} className="mt-4 inline-block underline">Back to Listings</Link></div>;
  return <SinglePageListingContext.Provider value={{ wizard: adapter, reviewWizard }}>
    {completed ? <Step11Done useWizardHook={useReviewWizard} /> : <div data-localized-form data-wizard-scroll-area className="user-listing-compact mx-auto w-full max-w-6xl space-y-4 px-4 pb-32 pt-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href={backHref} aria-disabled={busy || wizard.isSaving || reviewBusy} onClick={(event) => { if (busy || wizard.isSaving || reviewBusy || dirty && !window.confirm("You have unsaved details. Leave without saving them?")) event.preventDefault(); }} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-600"><ArrowLeft size={16} />{bulk ? "All Listings" : "My Listings"}</Link><h1 className="text-2xl font-bold text-slate-950">{bulk ? "Bulk Listing — Vehicle Details" : "List a Vehicle"}</h1><p className="mt-1 text-sm text-slate-500">All vehicle details on one page. {bulk ? "Save this vehicle, then submit your listings together for admin review." : "Your listing will go to admin for approval after submission."}</p></div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{listing.status?.replaceAll("_", " ") || "Not saved"}</span>
      </header>
      <fieldset disabled={busy || wizard.isSaving || reviewReady} className="min-w-0 space-y-4 disabled:opacity-75" onChangeCapture={invalidateReview} onClickCapture={(event) => { if (event.target.closest("button")) invalidateReview(); }}>
        <Section step={1} register={register}><Step1Category key={categoryId} useWizardHook={useSinglePageWizard} /></Section>
        {categoryId && <div key={categoryId} className="space-y-4">
          <Section step={2} register={register}><Step2ListingType useWizardHook={useSinglePageWizard} /></Section>
          {!bulk && !editing && <Section step={3} register={register}><Step3Plan useWizardHook={useSinglePageWizard} /></Section>}
          <Section step={4} register={register}><Step4VehicleInfo useWizardHook={useSinglePageWizard} /></Section>
          {!isPlate && <Section step={5} register={register}><Step5Specs useWizardHook={useSinglePageWizard} /></Section>}
          <Section step={6} register={register}><Step6Features useWizardHook={useSinglePageWizard} /></Section>
          <Section step={7} register={register}><Step7Media useWizardHook={useSinglePageWizard} /></Section>
          <Section step={8} register={register}><Step8Location useWizardHook={useSinglePageWizard} /></Section>
          <Section step={9} register={register}><Step9Pricing useWizardHook={useSinglePageWizard} /></Section>
        </div>}
      </fieldset>
      {message && <p role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">{message}</p>}
      {!bulk && reviewReady && <section id="listing-section-10" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><button type="button" disabled={reviewBusy || wizard.isSaving} onClick={() => { invalidateReview(); scrollToSection(9); }} className="mb-4 text-sm font-semibold text-blue-700 underline disabled:opacity-50">Edit vehicle details</button><Step10Review useWizardHook={useReviewWizard} onBusyChange={setReviewBusy} /></section>}
      {!reviewReady && <div className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3 rounded-t-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
        <button type="button" disabled={busy || wizard.isSaving || !categoryId} onClick={() => save(false)} className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold disabled:opacity-50">{editing ? "Save Progress" : "Save Draft"}</button>
        <button type="button" disabled={busy || wizard.isSaving || !categoryId} onClick={() => save(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />}{busy ? "Saving…" : editing ? "Save Changes" : bulk ? "Save & Return to All Listings" : "Review & Continue"}</button>
      </div>}
    </div>}
  </SinglePageListingContext.Provider>;
};
