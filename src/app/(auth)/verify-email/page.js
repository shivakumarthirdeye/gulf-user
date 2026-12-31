import { Suspense } from "react";

import PageLoader from "@/components/ui/PageLoader";
import VerifyEmailPage from "@/modules/auth/components/VerifyEmailPage";

export default function VerifyEmailRoute() {
  return (
    <Suspense fallback={<PageLoader />}>
      <VerifyEmailPage />
    </Suspense>
  );
}
