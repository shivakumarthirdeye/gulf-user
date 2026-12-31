"use client";

import { useEffect, useState, useCallback } from "react";
import { dealerApi, mergeDraft } from "../api/dealerApi";
import { INITIAL_DRAFT } from "../constants/dealerSteps";
import {
  redirectToPaymentUrl,
} from "@/modules/payment/paymentPopup";

export default function useDealerOnboarding() {
  const [draft, setDraft] = useState(INITIAL_DRAFT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Load Draft
  |--------------------------------------------------------------------------
  */

  const loadDraft = useCallback(async () => {
    const data = await dealerApi.getDraft();
    const merged = mergeDraft(INITIAL_DRAFT, data);

    setDraft(merged);
    return merged;
  }, []);

  useEffect(() => {
    let mounted = true;

    const fetchDraft = async () => {
      try {
        const merged = await loadDraft();

        if (!mounted) return;
      } catch (err) {
        console.error("Load Draft Error:", err);

        if (mounted) {
          setError(err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchDraft();

    return () => {
      mounted = false;
    };
  }, [loadDraft]);

  /*
  |--------------------------------------------------------------------------
  | Update Draft
  |--------------------------------------------------------------------------
  */

  const updateDraft = useCallback((patch) => {
    setDraft((prev) => {
      const next = mergeDraft(prev, patch);
      return next;
    });
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Save Draft
  |--------------------------------------------------------------------------
  */

  const persist = useCallback(
    async (patch = {}) => {
      setSaving(true);
      setError(null);

      try {
        const merged = mergeDraft(draft, patch);

        const saved = await dealerApi.saveDraft(merged);
        const nextDraft = mergeDraft(merged, saved);

        setDraft(nextDraft);

        return nextDraft;
      } catch (err) {
        console.error("Save Draft Error:", err);
        setError(err);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [draft]
  );

  /*
  |--------------------------------------------------------------------------
  | Final Submit
  |--------------------------------------------------------------------------
  */

  const submit = useCallback(async () => {
    setSaving(true);
    let redirectStarted = false;
    

    try {
      // Use the current draft instead of re-saving it.
      const latestDraft = draft;

      const planId =
        latestDraft.selectedPlan?.plan ||
        latestDraft.selectedPlan?._id ||
        latestDraft.selectedPlan?.id;

      if (!planId) {
        console.error("Selected Plan Object:", latestDraft.selectedPlan);
        throw new Error("Please select a subscription plan");
      }

      await dealerApi.submit({
        dealerId: latestDraft._id,
        planId: String(planId),
        durationDays: Number(
          latestDraft.selectedPlan.durationDays
        ),
        addOnPlanIds: (latestDraft.selectedAddOns || latestDraft.addOnSubscriptions || [])
          .map((addOn) => addOn.plan || addOn.addOn || addOn.planId || addOn._id || addOn)
          .filter(Boolean)
          .map(String),
      });

      const payment = await dealerApi.pay({
        dealerId: latestDraft._id,
        paymentMethod: latestDraft.payment?.paymentMethod,
      });

      if (payment?.payment?.redirectUrl) {
        // Same-tab Tap handoff avoids popup blocking after the async dealer
        // payment request in production latency conditions.
        redirectToPaymentUrl(payment.payment);
        redirectStarted = true;
        return {
          ...payment,
          paymentRedirectStarted: true,
        };
      }

      const finalDraft = mergeDraft(latestDraft, payment.dealer);

      setDraft(finalDraft);

      return {
        ...payment,
        dealer: finalDraft,
        completedPayment: payment.payment || null,
      };
    } catch (err) {
      console.error("Submit Error:", err);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [draft]);

  const resubmit = useCallback(async () => {
    setSaving(true);
    setError(null);

    try {
      const saved = await dealerApi.resubmit();
      const nextDraft = mergeDraft(draft, saved);

      setDraft(nextDraft);

      return nextDraft;
    } catch (err) {
      console.error("Resubmit Error:", err);
      setError(err);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [draft]);

  return {
    draft,
    loading,
    saving,
    error,
    updateDraft,
    persist,
    submit,
    resubmit,
    reloadDraft: loadDraft,
  };
}
