"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import PageLoader from "@/components/ui/PageLoader";

const GuestRoute = ({ children }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading } = useAuth();
  const redirectParam = searchParams.get("redirect");
  const redirectTo =
    redirectParam?.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : ROUTES.HOME;

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    router.replace(redirectTo);
  }, [isAuthenticated, isLoading, redirectTo, router]);

  if (isLoading) {
    return <PageLoader label="Preparing your account..." />;
  }

  if (isAuthenticated) {
    return <PageLoader label="Redirecting..." />;
  }

  return children;
};

export default GuestRoute;
