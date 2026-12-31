import { Suspense } from "react";

import PageLoader from "@/components/ui/PageLoader";
import GuestRoute from "@/routes/GuestRoute";
import LoginForm from "@/modules/auth/components/LoginForm";


export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <GuestRoute>
        <LoginForm initialMode="register" />
      </GuestRoute>
    </Suspense>
  );
}
