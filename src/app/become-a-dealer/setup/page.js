"use client";

import ProtectedRoute from "@/routes/ProtectedRoute";
import DealerOnboarding from "@/modules/dealer/components/DealerOnboarding";
import ApprovedDealerRedirectGuard from "@/routes/ApprovedDealerRedirectGuard";

export default function DealerSetupPage() {
  return (
    <ProtectedRoute>
      <ApprovedDealerRedirectGuard>
        <DealerOnboarding />
      </ApprovedDealerRedirectGuard>
    </ProtectedRoute>
  );
}
