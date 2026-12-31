"use client";

import DealerOnboarding from "@/modules/dealer/components/DealerOnboarding";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

export default function InterceptedDealerSetup() {
  return (
    <ApprovedDealerRedirectGuard>
      <DealerOnboarding />
    </ApprovedDealerRedirectGuard>
  );
}
